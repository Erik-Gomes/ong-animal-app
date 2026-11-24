import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  calcularSimilaridadeCosseno,
  isPerfilAdotanteCompleto,
  isPerfilAnimalCompleto,
} from '@/utils/utils';

const LIMIAR_MATCH = 75;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { animalId, userId } = body as {
      animalId?: string;
      userId?: string;
    };

    if (!animalId && !userId) {
      return NextResponse.json(
        { error: 'Informe animalId ou userId.' },
        { status: 400 },
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    // =========================================================================
    // FLUXO 1: Novo animal cadastrado, editado ou teve apto_adocao alterado
    // =========================================================================
    if (animalId) {
      const { data: animal, error: animalError } = await supabase
        .from('animais')
        .select('id, apto_adocao, perfil_comportamental_pet (*)')
        .eq('id', animalId)
        .single();

      if (animalError || !animal) {
        return NextResponse.json(
          { error: 'Animal não encontrado.' },
          { status: 404 },
        );
      }

      const perfilRaw = animal.perfil_comportamental_pet;
      const perfilAnimal = Array.isArray(perfilRaw) ? perfilRaw[0] : perfilRaw;

      // Remove matches antigos para manter a tabela sincronizada (sem duplicatas ou órfãos)
      await supabase.from('matches').delete().eq('id_animal', animalId);

      // Se não está apto para adoção ou está com vetor incompleto, não gera matches
      if (!animal.apto_adocao || !isPerfilAnimalCompleto(perfilAnimal)) {
        return NextResponse.json({
          success: true,
          totalMatches: 0,
          motivo: !animal.apto_adocao
            ? 'animal_indisponivel'
            : 'perfil_incompleto',
        });
      }

      const { data: adotantes, error: adotantesError } = await supabase
        .from('respostas_questionario')
        .select('*');

      if (adotantesError || !adotantes) {
        return NextResponse.json({ success: true, totalMatches: 0 });
      }

      const novosMatches = adotantes
        .map((adotante) => ({
          id_usuario: adotante.id_usuario,
          id_animal: animalId,
          score: calcularSimilaridadeCosseno(perfilAnimal, adotante),
          notificado: false,
        }))
        .filter((m) => m.score >= LIMIAR_MATCH);

      if (novosMatches.length > 0) {
        await supabase.from('matches').insert(novosMatches);
      }

      return NextResponse.json({
        success: true,
        totalMatches: novosMatches.length,
      });
    }

    // =========================================================================
    // FLUXO 2: Adotante preencheu ou atualizou o Teste de Perfil
    // =========================================================================
    const { data: adotante, error: adotanteError } = await supabase
      .from('respostas_questionario')
      .select('*')
      .eq('id_usuario', userId!)
      .single();

    if (adotanteError || !adotante) {
      return NextResponse.json(
        { error: 'Respostas do adotante não encontradas.' },
        { status: 404 },
      );
    }

    await supabase.from('matches').delete().eq('id_usuario', userId!);

    if (!isPerfilAdotanteCompleto(adotante)) {
      return NextResponse.json({
        success: true,
        totalMatches: 0,
        motivo: 'perfil_incompleto',
      });
    }

    // Busca somente animais marcados como aptos para adoção
    const { data: animaisAptos, error: animaisError } = await supabase
      .from('animais')
      .select('id, perfil_comportamental_pet (*)')
      .eq('apto_adocao', true);

    if (animaisError || !animaisAptos) {
      return NextResponse.json({ success: true, totalMatches: 0 });
    }

    const novosMatches = animaisAptos
      .map((animal) => {
        const perfilRaw = animal.perfil_comportamental_pet;
        const perfilAnimal = Array.isArray(perfilRaw)
          ? perfilRaw[0]
          : perfilRaw;

        return {
          id_usuario: userId!,
          id_animal: animal.id,
          score: calcularSimilaridadeCosseno(perfilAnimal, adotante),
          notificado: false,
        };
      })
      .filter((m) => m.score >= LIMIAR_MATCH);

    if (novosMatches.length > 0) {
      await supabase.from('matches').insert(novosMatches);
    }

    return NextResponse.json({
      success: true,
      totalMatches: novosMatches.length,
    });
  } catch (err) {
    console.error('Erro em /api/match-retroativo:', err);
    return NextResponse.json(
      { error: 'Erro interno ao processar match retroativo.' },
      { status: 500 },
    );
  }
}
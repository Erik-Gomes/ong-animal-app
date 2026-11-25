'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { PlusCircle, LayoutDashboard } from 'lucide-react';
import Link from 'next/link';
import { AdoptionGridUI, Animal } from './AdoptionGridUI';
import { AdoptionSwipe } from './AdoptionSwipe';
import {
  calcularSimilaridadeCosseno,
  isPerfilAdotanteCompleto,
  PerfilAnimal,
} from '@/utils/utils';

const LIMIAR_MATCH = 75;

export function AdoptionDiscovery() {
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    async function carregarDados() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const { data: perfil } = await supabase
            .from('perfis')
            .select('is_admin')
            .eq('id', session.user.id)
            .maybeSingle();

          if (perfil?.is_admin) {
            setIsAdmin(true);
            return;
          }
        }

        // Busca apenas animais marcados como aptos para adoção e cálculo de match
        const { data: animaisData, error: animaisError } = await supabase
          .from('animais')
          .select(
            `
            *,
            perfil_comportamental_pet (*)
          `,
          )
          .eq('apto_adocao', true);

        if (animaisError) {
          console.error('Erro ao buscar animais:', animaisError);
          return;
        }

        let animaisProcessados = (animaisData || []) as Animal[];

        if (session?.user) {
          const { data: respostasData } = await supabase
            .from('respostas_questionario')
            .select('*')
            .eq('id_usuario', session.user.id)
            .maybeSingle();

          if (respostasData && isPerfilAdotanteCompleto(respostasData)) {
            setHasProfile(true);

            animaisProcessados = animaisProcessados
              .map((animal) => {
                const perfilRaw = animal.perfil_comportamental_pet;
                const perfil = (
                  Array.isArray(perfilRaw) ? perfilRaw[0] : perfilRaw
                ) as PerfilAnimal | undefined;

                // Se qualquer uma das 7 dimensões estiver ausente/nula, retorna 0%
                const score = calcularSimilaridadeCosseno(
                  perfil,
                  respostasData,
                );

                return {
                  ...animal,
                  matchScore: score,
                };
              })
              // Mantém apenas compatibilidade >= 75% (descarta 0% e incompatíveis)
              .filter(
                (a) =>
                  a.matchScore !== undefined && a.matchScore >= LIMIAR_MATCH,
              )
              // Ordena do maior para o menor índice de compatibilidade
              .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
          }
        }

        setAnimais(animaisProcessados);
      } catch (error) {
        console.error('Erro inesperado ao carregar dados:', error);
      } finally {
        setLoading(false);
      }
    }

    carregarDados();
  }, []);

  // ==========================================
  // RENDERIZAÇÃO CONDICIONAL
  // ==========================================

  if (loading) {
    return (
      <div className="w-full text-center py-10 text-(--color-secondary)/50">
        Calculando os melhores matches para você...
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="w-full flex flex-col gap-6">
        <div className="flex items-center gap-3 border-b border-(--color-secondary)/10 pb-4">
          <LayoutDashboard className="text-(--color-primary)" size={32} />
          <h3 className="text-2xl font-bold text-(--color-secondary)">
            Painel de Gerenciamento da ONG
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/gerenciar-animais"
            className="bg-white p-6 rounded-3xl shadow-sm border border-(--color-secondary)/10 flex flex-col items-center text-center gap-3 hover:shadow-md hover:border-(--color-primary)/50 hover:-translate-y-1 transition-all group cursor-pointer"
          >
            <div className="bg-(--color-primary)/10 p-4 rounded-full text-(--color-primary) group-hover:scale-110 transition-transform duration-300">
              <PlusCircle size={32} />
            </div>
            <h4 className="font-bold text-lg text-(--color-secondary) group-hover:text-(--color-primary) transition-colors">
              Animais
            </h4>
            <p className="text-sm text-(--color-secondary)/60">
              Adicione um novo pet ao sistema para adoção.
            </p>
          </Link>

          <Link
            href="/gerenciar-eventos"
            className="bg-white p-6 rounded-3xl shadow-sm border border-(--color-secondary)/10 flex flex-col items-center text-center gap-3 hover:shadow-md hover:border-(--color-primary)/50 hover:-translate-y-1 transition-all group cursor-pointer"
          >
            <div className="bg-(--color-primary)/10 p-4 rounded-full text-(--color-primary) group-hover:scale-110 transition-transform duration-300">
              <PlusCircle size={32} />
            </div>
            <h4 className="font-bold text-lg text-(--color-secondary) group-hover:text-(--color-primary) transition-colors">
              Eventos
            </h4>
            <p className="text-sm text-(--color-secondary)/60">
              Crie ou edite eventos no calendário UPAR.
            </p>
          </Link>
        </div>
      </div>
    );
  }

  if (hasProfile) {
    return (
      <div className="w-full flex flex-col gap-6 items-center">
        <div className="mb-2 text-center">
          <h3 className="text-2xl font-bold text-(--color-secondary)">
            Seus Melhores Matches
          </h3>
          <p className="text-sm text-(--color-secondary)/60">
            Arraste para a direita para gostar ou para a esquerda para passar.
          </p>
        </div>

        <div className="w-full">
          <AdoptionSwipe animais={animais} />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6">
      <div className="mb-2">
        <h3 className="text-2xl font-bold text-(--color-secondary)">
          Encontre seu novo amigo
        </h3>
        <p className="text-sm text-(--color-secondary)/60">
          Responda ao questionário de adoção para ativar o algoritmo de match!
        </p>
      </div>
      <AdoptionGridUI animais={animais} />
    </div>
  );
}
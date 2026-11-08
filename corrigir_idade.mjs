import { createClient } from '@supabase/supabase-js';

// Use as suas chaves do Supabase aqui (Service Role Key)
const supabase = createClient('https://homkkfxznnangjywgunt.supabase.co', 'sb_secret_v6tWF-CG_3ccKgkNu4uwDA_1FP8wALu');

async function corrigirDatas() {
  console.log('A buscar animais sem data de nascimento...');
  
  // 1. Busca todos os animais que têm a coluna 'idade' preenchida mas 'data_nascimento' nula
  const { data: animais, error } = await supabase
    .from('animais')
    .select('id, idade')
    .is('data_nascimento', null)
    .not('idade', 'is', null)
    .not('idade', 'eq', 'EMPTY');

  if (error) {
    console.error('Erro ao buscar dados:', error);
    return;
  }

  console.log(`Encontrados ${animais.length} animais para corrigir.`);

  let sucesso = 0;
  const dataReferencia = new Date('2026-10-19'); // Data atual do sistema

  for (const animal of animais) {
    // 2. Extrai os anos, meses e dias do texto usando Expressão Regular
    const regex = /(\d+)\s*anos?,\s*(\d+)\s*meses?\s*e\s*(\d+)\s*dias?/;
    const match = animal.idade.match(regex);

    if (match) {
      const anos = parseInt(match[1]);
      const meses = parseInt(match[2]);
      const dias = parseInt(match[3]);

      // 3. Subtrai o tempo à data de referência para descobrir a data de nascimento
      let dataNasc = new Date(dataReferencia);
      dataNasc.setFullYear(dataNasc.getFullYear() - anos);
      dataNasc.setMonth(dataNasc.getMonth() - meses);
      dataNasc.setDate(dataNasc.getDate() - dias);

      // Formata para YYYY-MM-DD
      const dataFormatada = dataNasc.toISOString().split('T')[0];

      // 4. Atualiza o banco de dados E pede a linha de volta
      const { data: linhaAtualizada, error: updateError } = await supabase
        .from('animais')
        .update({ data_nascimento: dataFormatada })
        .eq('id', animal.id)
        .select(); // <--- O ".select()" força o Supabase a confirmar a alteração

      if (updateError) {
        console.error(`❌ Erro no banco para ${animal.id}:`, updateError.message);
      } else if (!linhaAtualizada || linhaAtualizada.length === 0) {
        console.log(`⚠️ Bloqueado: O Supabase impediu a atualização do ${animal.id}.`);
      } else {
        sucesso++;
        console.log(`✅ Corrigido [${animal.id}]: ${animal.idade} -> ${dataFormatada}`);
      }
    }
  }
  
  console.log(`\nConcluído! ${sucesso} datas de nascimento geradas e salvas com sucesso.`);
}

corrigirDatas();
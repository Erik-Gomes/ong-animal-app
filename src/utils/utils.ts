export function calcularIdade(dataNascimento: string | null): string {
  if (!dataNascimento) return 'Idade desconhecida';

  const nascimento = new Date(dataNascimento);
  const hoje = new Date();

  let anos = hoje.getFullYear() - nascimento.getFullYear();
  let meses = hoje.getMonth() - nascimento.getMonth();

  // Ajusta se o mês atual for anterior ao mês de nascimento
  // ou se for o mesmo mês, mas o dia atual for anterior ao dia do nascimento
  if (meses < 0 || (meses === 0 && hoje.getDate() < nascimento.getDate())) {
    anos--;
    meses += 12;
  }

  if (anos > 0) {
    return anos === 1 ? '1 ano' : `${anos} anos`;
  } else if (meses > 0) {
    return meses === 1 ? '1 mês' : `${meses} meses`;
  } else {
    return 'Menos de 1 mês';
  }
}

export interface PerfilAnimal {
  porte?: number | string | null;
  idade_perfil?: number | string | null;
  nivel_energia?: number | string | null;
  sociabilidade_crianca?: number | string | null;
  sociabilidade_animais?: number | string | null;
  necessidade_espaco?: number | string | null;
  independencia?: number | string | null;
  [key: string]: unknown; // Permite outras propriedades adicionais do banco
}

// Define a estrutura esperada para o perfil do adotante
export interface PerfilAdotante {
  porte_escolhido?: number | string | null;
  faixa_etaria?: number | string | null;
  disposicao_passeios?: number | string | null;
  sociabilidade_crianca?: number | string | null;
  sociabilidade_animais?: number | string | null;
  tamanho_residencia?: number | string | null;
  tempo_sozinho?: number | string | null;
  [key: string]: unknown; // Permite outras propriedades adicionais do banco
}

function parseDimensaoValida(
  valor: number | string | null | undefined,
): number | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const num = Number(valor);
  if (!Number.isInteger(num) || num < 1 || num > 3) return null;
  return num;
}

export function isPerfilAnimalCompleto(perfil?: PerfilAnimal | null): boolean {
  if (!perfil) return false;
  const campos = [
    perfil.porte,
    perfil.idade_perfil,
    perfil.nivel_energia,
    perfil.sociabilidade_crianca,
    perfil.sociabilidade_animais,
    perfil.necessidade_espaco,
    perfil.independencia,
  ];
  return campos.every((v) => parseDimensaoValida(v) !== null);
}

export function isPerfilAdotanteCompleto(
  perfil?: PerfilAdotante | null,
): boolean {
  if (!perfil) return false;
  const campos = [
    perfil.porte_escolhido,
    perfil.faixa_etaria,
    perfil.disposicao_passeios,
    perfil.sociabilidade_crianca,
    perfil.sociabilidade_animais,
    perfil.tamanho_residencia,
    perfil.tempo_sozinho,
  ];
  return campos.every((v) => parseDimensaoValida(v) !== null);
}

export function calcularSimilaridadeCosseno(
  perfilAnimal?: PerfilAnimal | null,
  perfilAdotante?: PerfilAdotante | null,
): number {
  if (!perfilAnimal || !perfilAdotante) return 0;

  const brutoA = [
    perfilAnimal.porte,
    perfilAnimal.idade_perfil,
    perfilAnimal.nivel_energia,
    perfilAnimal.sociabilidade_crianca,
    perfilAnimal.sociabilidade_animais,
    perfilAnimal.necessidade_espaco,
    perfilAnimal.independencia,
  ];

  const brutoB = [
    perfilAdotante.porte_escolhido,
    perfilAdotante.faixa_etaria,
    perfilAdotante.disposicao_passeios,
    perfilAdotante.sociabilidade_crianca,
    perfilAdotante.sociabilidade_animais,
    perfilAdotante.tamanho_residencia,
    perfilAdotante.tempo_sozinho,
  ];

  // Trava de segurança: se qualquer uma das 7 respostas estiver ausente/inválida, retorna 0%
  const vetorA = brutoA.map(parseDimensaoValida);
  const vetorB = brutoB.map(parseDimensaoValida);

  if (vetorA.some((v) => v === null) || vetorB.some((v) => v === null)) {
    return 0;
  }

  let produtoEscalar = 0;
  let normaA = 0;
  let normaB = 0;

  for (let i = 0; i < vetorA.length; i++) {
    // Centraliza a escala {1, 2, 3} -> {-1, 0, 1}
    const a = (vetorA[i] as number) - 2;
    const b = (vetorB[i] as number) - 2;
    produtoEscalar += a * b;
    normaA += a * a;
    normaB += b * b;
  }

  // Caso limite: perfil totalmente neutro [2, 2, 2, 2, 2, 2, 2] gera norma 0 após centralização
  if (normaA === 0 && normaB === 0) return 100;
  if (normaA === 0 || normaB === 0) return 50;

  const cosseno = produtoEscalar / (Math.sqrt(normaA) * Math.sqrt(normaB));
  if (!Number.isFinite(cosseno)) return 0;

  // Proteção contra ruído de ponto flutuante e normalização de [-1, 1] para [0%, 100%]
  const cossenoSeguro = Math.min(Math.max(cosseno, -1), 1);
  const porcentagem = Math.round(((cossenoSeguro + 1) / 2) * 100);
  return Math.min(Math.max(porcentagem, 0), 100);
}
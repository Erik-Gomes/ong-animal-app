'use client';

import { useState, useMemo } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { PawPrint, UserPlus } from 'lucide-react';
import Link from 'next/link';
import BackBttn from '@/components/BackBttn';

function traduzirErroCadastro(mensagem: string): string {
  const msg = mensagem.toLowerCase();
  if (msg.includes('already registered') || msg.includes('already exists')) {
    return 'Este e-mail já está cadastrado. Tente fazer login.';
  }
  if (msg.includes('invalid email')) {
    return 'Informe um endereço de e-mail válido.';
  }
  if (msg.includes('password') && msg.includes('6')) {
    return 'A senha deve ter no mínimo 6 caracteres.';
  }
  return 'Não foi possível concluir o cadastro. Verifique os dados e tente novamente.';
}

export default function CadastroPage() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const supabase = useMemo(() => createClient(), []);

  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();

    if (!nomeLimpo) {
      setErro('Por favor, informe seu nome completo.');
      return;
    }

    setLoading(true);

    // 1. Cria o usuário no Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email: emailLimpo,
      password,
      options: {
        data: {
          nome: nomeLimpo,
        },
      },
    });

    if (error) {
      setErro(traduzirErroCadastro(error.message));
      setLoading(false);
      return;
    }

    if (!data.user) {
      setErro('Não foi possível criar a conta no momento. Tente novamente.');
      setLoading(false);
      return;
    }

    // Quando a confirmação por e-mail está ativa e o e-mail já existe, o Supabase retorna identities vazio
    if (data.user.identities && data.user.identities.length === 0) {
      setErro('Este e-mail já está cadastrado. Tente fazer login.');
      setLoading(false);
      return;
    }

    // 2. Insere ou atualiza o usuário na tabela 'perfis' como Adotante (is_admin = false)
    const { error: perfilError } = await supabase.from('perfis').upsert(
      {
        id: data.user.id,
        nome: nomeLimpo,
        is_admin: false,
      },
      { onConflict: 'id' },
    );

    if (perfilError) {
      console.error('Erro ao criar perfil:', perfilError);
    }

    setSucesso(true);
    setLoading(false);

    // Redireciona para o login após 2 segundos
    setTimeout(() => {
      router.push('/login');
    }, 2000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-(--color-background) px-6">
      <BackBttn className="mb-8" />
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-lg border border-(--color-secondary)/10">
        {sucesso ? (
          <div className="flex flex-col items-center text-center py-10">
            <div className="bg-green-100 p-4 rounded-full mb-4 text-green-600">
              <UserPlus size={40} />
            </div>
            <h2 className="text-2xl font-bold text-(--color-secondary)">
              Conta Criada!
            </h2>
            <p className="text-(--color-secondary)/60 mt-2">
              Você já pode adotar seu novo melhor amigo. Redirecionando para o
              login...
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center mb-8">
              <div className="bg-(--color-primary)/10 p-4 rounded-full mb-4 text-(--color-primary)">
                <PawPrint size={40} />
              </div>
              <h1 className="text-3xl font-black text-(--color-secondary)">
                Criar Conta
              </h1>
              <p className="text-sm font-medium text-(--color-secondary)/60 text-center mt-2">
                Junte-se a nós e encontre o seu pet ideal.
              </p>
            </div>

            <form onSubmit={handleCadastro} className="flex flex-col gap-4">
              {erro && (
                <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-bold text-center border border-red-100">
                  {erro}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-(--color-secondary) ml-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  className="px-4 py-3 rounded-xl border border-(--color-secondary)/20 focus:outline-none focus:border-(--color-primary) focus:ring-1 focus:ring-(--color-primary) transition-all text-(--color-secondary)"
                  placeholder="Seu nome"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-(--color-secondary) ml-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="px-4 py-3 rounded-xl border border-(--color-secondary)/20 focus:outline-none focus:border-(--color-primary) focus:ring-1 focus:ring-(--color-primary) transition-all text-(--color-secondary)"
                  placeholder="seu@email.com"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-(--color-secondary) ml-1">
                  Senha
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="px-4 py-3 rounded-xl border border-(--color-secondary)/20 focus:outline-none focus:border-(--color-primary) focus:ring-1 focus:ring-(--color-primary) transition-all text-(--color-secondary)"
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-4 w-full bg-(--color-primary) text-white font-bold py-4 rounded-xl hover:bg-(--color-primary)/90 transition-all shadow-md flex justify-center items-center disabled:opacity-70"
              >
                {loading ? 'Criando conta...' : 'Cadastrar'}
              </button>
            </form>

            <div className="mt-6 text-center text-sm font-medium text-(--color-secondary)/60">
              Já tem uma conta?{' '}
              <Link href="/login" className="text-(--color-primary) font-bold">
                Faça login aqui
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
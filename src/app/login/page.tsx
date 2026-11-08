'use client';

import { useState } from 'react';
import {Chrome} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { PawIcon } from '@/components/icons/PawIcon';
import BackBttn from '@/components/BackBttn';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Usamos o nosso cliente configurado com App Frameworks!
  const supabase = createClient();

  const handleGoogleLogin = async () => {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      // Redireciona de volta para a home ou dashboard após o login
      redirectTo: `${window.location.origin}/`, 
    },
  });

  if (error) {
    console.error("Erro ao fazer login com Google:", error.message);
    // Aqui você pode setar um estado de erro para mostrar na tela
  }
};

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErro('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErro('Email ou senha incorretos.');
      setLoading(false);
    } else {
      // Deu certo! Redireciona para a tela inicial
      router.push('/');
      router.refresh(); // Força a página inicial a ver que estamos logados
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-(--color-background) px-6">
      <BackBttn className="mb-8" />
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-lg border border-(--color-secondary)/10">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-(--color-primary)/10 p-4 rounded-full mb-4 text-(--color-primary)">
            <PawIcon size={40} />
          </div>
          <h1 className="text-3xl font-black text-(--color-secondary)">
            Bem-vindo(a)
          </h1>
          <p className="text-sm font-medium text-(--color-secondary)/60 text-center mt-2">
            Faça login e conheça mais sobre a UPAR.
          </p>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-5">
          {erro && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-bold text-center border border-red-100">
              {erro}
            </div>
          )}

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
              className="px-4 py-3 rounded-xl border border-(--color-secondary)/20 focus:outline-none focus:border-(--color-primary) focus:ring-1 focus:ring-(--color-primary) transition-all text-(--color-secondary)"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full bg-(--color-primary) text-white font-bold py-4 rounded-xl hover:bg-(--color-primary)/90 transition-all shadow-md flex justify-center items-center disabled:opacity-70"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>

          {/* <div className="mt-4 flex flex-col gap-4">
            <div className="relative flex items-center justify-center">
              <span className="absolute bg-white px-2 text-sm text-gray-500">ou</span>
              <div className="w-full border-t border-gray-200"></div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 font-bold text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Chrome size={20} className="text-blue-500" />
              Continuar com o Google
            </button>
          </div> */}

          <div className="flex justify-center items-center mt-4">
            <a
              href="/esqueci-senha"
              className="text-sm text-(--color-primary) hover:underline"
            >
              Esqueci minha senha
            </a>
          </div>

          <div>
            <p className="text-sm text-(--color-secondary)/60 mt-4 text-center">
              Não tem uma conta?{' '}
              <a
                href="/signup"
                className="text-(--color-primary) font-bold hover:underline"
              >
                Cadastre-se
              </a>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}

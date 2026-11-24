'use client';

import { useState, useEffect } from 'react';
import { ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import { isPerfilAdotanteCompleto } from '@/utils/utils';

export function MatchBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    async function checkVisibility() {
      try {
        // 1. Verifica se há alguém logado
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          setIsVisible(false);
          return;
        }

        // 2. Oculta o banner para administradores da ONG
        const { data: perfil } = await supabase
          .from('perfis')
          .select('is_admin')
          .eq('id', session.user.id)
          .maybeSingle();

        if (perfil?.is_admin) {
          setIsVisible(false);
          return;
        }

        // 3. Verifica se o adotante já possui as 7 respostas válidas preenchidas
        const { data: respostas } = await supabase
          .from('respostas_questionario')
          .select('*')
          .eq('id_usuario', session.user.id)
          .maybeSingle();

        if (respostas && isPerfilAdotanteCompleto(respostas)) {
          setIsVisible(false);
        } else {
          setIsVisible(true);
        }
      } catch (err) {
        console.error('Erro ao verificar visibilidade do MatchBanner:', err);
        setIsVisible(false);
      } finally {
        setLoading(false);
      }
    }

    checkVisibility();
  }, []);

  if (loading || !isVisible) {
    return null;
  }

  return (
    <div className="w-full bg-(--color-secondary) rounded-[var(--radius-4xl)] p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg shadow-(--color-secondary)/10">
      {/* Área de Texto */}
      <div className="flex-1 text-center md:text-left">
        <p className="text-(--color-background)/80 text-md md:text-lg">
          Ainda não encontrou seu match? Preencha o formulário de
          compatibilidade e veja quais animais combinam perfeitamente com o seu
          estilo de vida!
        </p>
      </div>

      {/* Botão de Ação */}
      <Link
        href="/questionario"
        className="group flex items-center gap-3 bg-(--color-background) text-(--color-secondary) px-8 py-4 rounded-full font-bold text-md hover:bg-(--color-primary) hover:text-(--color-background) transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-1 whitespace-nowrap"
      >
        <ClipboardList
          size={16}
          className="group-hover:scale-110 transition-transform"
        />
        Preencher Agora
      </Link>
    </div>
  );
}
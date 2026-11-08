'use client';

import { useState, useEffect } from 'react';
import { PawIcon } from '@/components/icons/PawIcon';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  X,
  User,
  CalendarHeart,
  HandHeart,
  CircleDollarSign,
  Package,
  LogOut,
  Settings,
  PlusCircle,
  Users,
  CalendarDays,
} from 'lucide-react';

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLogado, setIsLogado] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [primeiroNome, setPrimeiroNome] = useState('');
  const [mostrarBalao, setMostrarBalao] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function getUser() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        setIsLogado(true);
        const nomeCompleto = session.user.user_metadata?.nome || 'Usuário';
        setPrimeiroNome(nomeCompleto.split(' ')[0]);

        const { data: perfil } = await supabase
          .from('perfis')
          .select('is_admin')
          .eq('id', session.user.id)
          .single();

        if (perfil?.is_admin) {
          setIsAdmin(true);
        }
      }
    }

    getUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setIsLogado(true);
        const nomeCompleto = session.user.user_metadata?.nome || 'Usuário';
        setPrimeiroNome(nomeCompleto.split(' ')[0]);

        const { data: perfil } = await supabase
          .from('perfis')
          .select('is_admin')
          .eq('id', session.user.id)
          .single();

        setIsAdmin(!!perfil?.is_admin);
      } else {
        setIsLogado(false);
        setIsAdmin(false);
        setPrimeiroNome('');
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  // --- Efeito para o Balão Informativo ---
  useEffect(() => {
    const timer = setTimeout(() => {
      const jaViuTutorial = localStorage.getItem('tutorial_patinha_visto');
      if (!jaViuTutorial && !isLogado) {
        setMostrarBalao(true);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [isLogado]);

  const fecharBalao = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMostrarBalao(false);
    localStorage.setItem('tutorial_patinha_visto', 'true');
  };

  const handleOpenMenu = () => {
    fecharBalao();
    setIsOpen(true);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsOpen(false);
    router.push('/login');
  };

  return (
    <>
      <header className="flex justify-end py-6 px-8 relative z-30">
        <div className="relative flex flex-col items-end">
          
          {/* BOTÃO DA PATINHA */}
          <button
            onClick={handleOpenMenu}
            className="text-(--color-secondary) hover:text-(--color-primary) hover:scale-110 transition-all duration-200 relative z-10"
            aria-label="Abrir menu"
          >
            <PawIcon size={42} />
          </button>

          {/* BALÃO INFORMATIVO */}
          {mostrarBalao && (
            <div className="absolute top-[52px] right-0 w-72 bg-gray-100 rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.12)] border border-gray-300 z-50 flex flex-col origin-top-right animate-in fade-in zoom-in duration-300 ease-out">
              
              {/* Seta (Apontando para a patinha) */}
              <div className="absolute -top-2 right-4 w-4 h-4 bg-gray-100 border-t border-l border-gray-300 rotate-45"></div>
              
              {/* Cabeçalho do Card */}
              <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100 relative z-10">
                <h4 className="font-bold text-gray-800 text-sm">Bem-vindo à UPAR!</h4>
                <button 
                  onClick={fecharBalao} 
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Fechar"
                >
                  <X size={16} strokeWidth={2.5} />
                </button>
              </div>
              
              {/* Corpo e Botões */}
              <div className="p-4 relative z-10">
                <p className="text-sm text-black leading-relaxed mb-5">
                  Acesse o menu para criar sua conta. Depois, preencha o questionário para ativar o nosso algoritmo de match!
                </p>
                
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-400 font-medium">1 de 1</span>
                  <button 
                    onClick={fecharBalao}
                    className="bg-(--color-primary) hover:bg-(--color-primary)/80 text-white text-xs font-bold px-5 py-2 rounded-lg transition-colors shadow-sm"
                  >
                    Entendi
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>
      </header>

      {/* OVERLAY DO MENU */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* MENU LATERAL */}
      <div
        className={`fixed top-0 right-0 h-full w-80 bg-(--color-background) shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex justify-end p-6">
          <button
            onClick={() => setIsOpen(false)}
            className="text-(--color-secondary) hover:text-(--color-primary) transition-colors"
          >
            <X size={28} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 flex flex-col gap-8">
          {/* PERFIL DO USUÁRIO */}
          {isLogado ? (
            <div className="flex flex-col items-center gap-3 pb-6 border-b border-(--color-secondary)/10">
              <div className="w-20 h-20 bg-(--color-secondary)/20 rounded-full flex items-center justify-center text-(--color-secondary)">
                {isAdmin ? <Settings size={40} /> : <User size={40} />}
              </div>
              <div className="text-center">
                <h3 className="font-bold text-lg text-(--color-secondary)">
                  Olá, {primeiroNome}
                </h3>
                {isAdmin ? (
                  <span className="text-sm font-bold text-(--color-primary) mt-1 block">
                    Painel de Controle ONG
                  </span>
                ) : (
                  <Link
                    href="/questionario"
                    onClick={() => setIsOpen(false)}
                    className="text-sm text-(--color-primary) mt-1 block"
                  >
                    Refazer teste de perfil
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 pb-6 border-b border-(--color-secondary)/10">
              <div className="w-20 h-20 bg-(--color-secondary)/10 rounded-full flex items-center justify-center text-(--color-secondary)/40">
                <User size={40} />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-lg text-(--color-secondary)">
                  Olá, Visitante
                </h3>
                <Link
                  href="/login"
                  onClick={() => setIsOpen(false)}
                  className="text-sm font-bold text-(--color-primary) mt-1 block hover:scale-110 transition-all duration-200"
                >
                  Faça login ou cadastre-se
                </Link>
              </div>
            </div>
          )}

          {/* MENUS ESPECÍFICOS */}
          {isAdmin ? (
            <div className="flex flex-col gap-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-(--color-secondary)/50">
                Gerenciamento
              </h4>
              <Link href="/cadastro-animal">
                <button className="flex items-center gap-3 text-(--color-secondary) hover:text-(--color-primary) font-medium transition-colors">
                  <PlusCircle size={20} /> Cadastrar Animal
                </button>
              </Link>
              <Link href="/gerenciar-animais">
                <button className="flex items-center gap-3 text-(--color-secondary) hover:text-(--color-primary) font-medium transition-colors">
                  <PlusCircle size={20} /> Gerenciar Animais
                </button>
              </Link>
              <Link href="/gerenciar-eventos"> 
                <button className="flex items-center gap-3 text-(--color-secondary) hover:text-(--color-primary) font-medium transition-colors">
                  <CalendarDays size={20} /> Gerenciar Eventos
                </button>
              </Link>
              <button className="flex items-center gap-3 text-(--color-secondary) hover:text-(--color-primary) font-medium transition-colors">
                <Users size={20} /> Ver Adotantes
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-(--color-secondary)/50">
                  Envolva-se
                </h4>
                <button className="flex items-center gap-3 text-(--color-secondary) hover:text-(--color-primary) font-medium transition-colors">
                  <CalendarHeart size={20} /> Agendar Visita
                </button>
                <button className="flex items-center gap-3 text-(--color-secondary) hover:text-(--color-primary) font-medium transition-colors">
                  <HandHeart size={20} /> Seja um Voluntário
                </button>
              </div>

              <div className="flex flex-col gap-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-(--color-secondary)/50">
                  Apoie a Causa
                </h4>
                <button className="flex items-center gap-3 text-(--color-secondary) hover:text-(--color-primary) font-medium transition-colors">
                  <CircleDollarSign size={20} /> Contribuição em Dinheiro
                </button>
                <button className="flex items-center gap-3 text-(--color-secondary) hover:text-(--color-primary) font-medium transition-colors">
                  <Package size={20} /> Doar Produtos/Ração
                </button>
              </div>
            </>
          )}
        </div>

        {isLogado && (
          <div className="p-6 border-t border-(--color-secondary)/10">
            <button
              onClick={handleLogout}
              className="group flex items-center gap-3 w-full p-3 rounded-2xl text-(--color-secondary) hover:bg-(--color-primary)/10 transition-colors"
            >
              <LogOut
                size={20}
                className="group-hover:text-(--color-primary) transition-colors"
              />
              <span className="font-medium group-hover:text-(--color-primary) transition-colors">
                Sair da conta
              </span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}
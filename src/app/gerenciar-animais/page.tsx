'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PlusCircle, Edit, Search } from 'lucide-react';
import {
  calcularIdade,
  isPerfilAnimalCompleto,
  PerfilAnimal,
} from '@/utils/utils';
import BackBttn from '@/components/BackBttn';
import { SlideToggle } from '@/components/ui/SlideToggle';

interface Animal {
  id: string;
  nome: string;
  especie: string;
  genero: string;
  data_nascimento: string | null;
  fotos: string[];
  apto_adocao: boolean;
  perfil_comportamental_pet?: PerfilAnimal | PerfilAnimal[];
}

export default function GerenciarAnimaisPage() {
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<
    'todos' | 'aptos' | 'indisponiveis'
  >('todos');
  const [atualizandoId, setAtualizandoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function carregarDados() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) return router.push('/');

      const { data: perfil } = await supabase
        .from('perfis')
        .select('is_admin')
        .eq('id', session.user.id)
        .single();
      if (!perfil?.is_admin) return router.push('/');

      const { data, error } = await supabase
        .from('animais')
        .select('*, perfil_comportamental_pet (*)')
        .order('nome', { ascending: true });

      if (!error && data) {
        setAnimais(data as Animal[]);
      }
      setLoading(false);
    }
    carregarDados();
  }, [router, supabase]);

  const handleToggleApto = async (animal: Animal, novoStatus: boolean) => {
    const perfilRaw = animal.perfil_comportamental_pet;
    const perfil = Array.isArray(perfilRaw) ? perfilRaw[0] : perfilRaw;

    if (novoStatus && !isPerfilAnimalCompleto(perfil)) {
      alert(
        `Complete as 7 características comportamentais de ${animal.nome} antes de liberá-lo para adoção e cálculo de match.`,
      );
      return;
    }

    setAtualizandoId(animal.id);

    // Atualização otimista na tela
    setAnimais((prev) =>
      prev.map((a) =>
        a.id === animal.id ? { ...a, apto_adocao: novoStatus } : a,
      ),
    );

    const { error } = await supabase
      .from('animais')
      .update({ apto_adocao: novoStatus })
      .eq('id', animal.id);

    if (error) {
      console.error('Erro ao atualizar status de adoção:', error);
      // Reverte em caso de falha
      setAnimais((prev) =>
        prev.map((a) =>
          a.id === animal.id ? { ...a, apto_adocao: !novoStatus } : a,
        ),
      );
      alert('Não foi possível alterar o status deste animal.');
      setAtualizandoId(null);
      return;
    }

    // Disparo assíncrono em background (gera ou remove matches conforme o novo status)
    fetch('/api/match-retroativo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ animalId: animal.id }),
    }).catch((err) =>
      console.error('Erro ao atualizar matches retroativos:', err),
    );

    setAtualizandoId(null);
  };

  const animaisFiltrados = animais.filter((animal) => {
    const bateNome = animal.nome.toLowerCase().includes(busca.toLowerCase());
    if (!bateNome) return false;
    if (filtroStatus === 'aptos') return animal.apto_adocao;
    if (filtroStatus === 'indisponiveis') return !animal.apto_adocao;
    return true;
  });

  return (
    <div className="min-h-screen bg-(--color-background) pb-20">
      <div className="max-w-6xl mx-auto pt-10 px-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="mb-4">
              <BackBttn />
            </div>
            <h1 className="text-3xl font-black text-(--color-secondary)">
              Gerenciar Animais
            </h1>
            <p className="text-sm font-medium text-(--color-secondary)/60 mt-1">
              Ative o botão de adoção para incluir o animal no algoritmo de
              match ou clique no card para editar.
            </p>
          </div>

          <Link
            href="/cadastro-animal"
            className="flex items-center gap-2 bg-(--color-primary) text-white px-6 py-3 rounded-xl font-bold shadow-md hover:bg-(--color-primary)/90 transition-all hover:-translate-y-1"
          >
            <PlusCircle size={20} />
            Cadastrar Novo Animal
          </Link>
        </div>

        {/* Barra de Busca + Filtro de Disponibilidade */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-(--color-secondary)/10 flex items-center gap-3">
            <Search size={20} className="text-(--color-secondary)/40" />
            <input
              type="text"
              placeholder="Buscar pet pelo nome..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full bg-transparent border-none focus:outline-none text-(--color-secondary) font-medium"
            />
          </div>

          <div className="flex items-center gap-2">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'aptos', label: 'Aptos' },
                { id: 'indisponiveis', label: 'Indisponíveis' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroStatus(f.id)}
                className={`px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                  filtroStatus === f.id
                    ? 'bg-(--color-primary) text-white shadow-sm'
                    : 'bg-white text-(--color-secondary)/70 border border-(--color-secondary)/10 hover:border-(--color-primary)'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-10 text-(--color-secondary)/50 font-bold">
            Carregando animais...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {animaisFiltrados.map((animal) => {
              const perfilRaw = animal.perfil_comportamental_pet;
              const perfil = Array.isArray(perfilRaw)
                ? perfilRaw[0]
                : perfilRaw;
              const perfilCompleto = isPerfilAnimalCompleto(perfil);

              return (
                <div
                  key={animal.id}
                  className="bg-white border border-(--color-secondary)/10 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:border-(--color-primary)/50 transition-all group flex flex-col relative"
                >
                  <Link
                    href={`/gerenciar-animais/${animal.id}`}
                    className="flex flex-col flex-1"
                  >
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10 text-(--color-primary)">
                      <Edit size={18} />
                    </div>

                    <div className="h-48 w-full bg-gray-200 overflow-hidden relative">
                      {animal.fotos && animal.fotos.length > 0 ? (
                        <img
                          src={animal.fotos[0]}
                          alt={animal.nome}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400 font-medium">
                          Sem Foto
                        </div>
                      )}

                      {!perfilCompleto && (
                        <span className="absolute bottom-2 left-2 bg-amber-500/95 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                          Perfil incompleto
                        </span>
                      )}
                    </div>

                    <div className="p-5 pb-3 flex flex-col gap-1">
                      <h4 className="text-xl font-extrabold text-(--color-secondary) group-hover:text-(--color-primary) transition-colors">
                        {animal.nome}
                      </h4>
                      <p className="text-sm font-medium text-(--color-secondary)/60">
                        {animal.especie} • {animal.genero} •{' '}
                        {calcularIdade(animal.data_nascimento)}
                      </p>
                    </div>
                  </Link>

                  {/* Rodapé com Botão Slide: Apto para Adoção / Match */}
                  <div className="px-5 py-3.5 mt-auto border-t border-(--color-secondary)/10 flex items-center justify-between bg-gray-50/70">
                    <span
                      className={`text-xs font-bold ${
                        animal.apto_adocao
                          ? 'text-emerald-600'
                          : 'text-(--color-secondary)/50'
                      }`}
                    >
                      {animal.apto_adocao
                        ? 'Apto para adoção'
                        : 'Indisponível p/ match'}
                    </span>

                    <SlideToggle
                      checked={animal.apto_adocao}
                      disabled={atualizandoId === animal.id}
                      label={`Alternar disponibilidade de ${animal.nome}`}
                      onChange={(novoStatus) =>
                        handleToggleApto(animal, novoStatus)
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
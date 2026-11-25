'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import BackBttn from '@/components/BackBttn';
import { CustomSelect } from '@/components/ui/CustomSelect';

interface Evento {
  id: string;
  titulo: string;
  data_completa: string;
  local: string | null;
  horario: string | null;
}

const LOCAIS_PADRAO = [
  'Canil da UPAR',
  'Praça Dom Pedro II',
  'Quadra da ABID',
];

const OPCOES_LOCAL = [
  { value: 'Canil da UPAR', label: 'Canil da UPAR' },
  { value: 'Praça Dom Pedro II', label: 'Praça Dom Pedro II' },
  { value: 'Quadra da ABID', label: 'Quadra da ABID' },
  { value: 'Outro', label: 'Outro (digitar local...)' },
];

export default function GerenciarEventos() {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [isOutroLocal, setIsOutroLocal] = useState(false);
  const [erro, setErro] = useState('');

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [formData, setFormData] = useState({
    titulo: '',
    data_completa: '',
    local: '',
    horario: '',
  });

  const [editandoId, setEditandoId] = useState<string | null>(null);

  const fetchEventosFuturos = useCallback(async () => {
    setLoading(true);
    try {
      // Usa data local (YYYY-MM-DD) para evitar corte antecipado por UTC após 21h
      const hoje = new Date().toLocaleDateString('en-CA');

      const { data, error } = await supabase
        .from('eventos')
        .select('*')
        .gte('data_completa', hoje)
        .order('data_completa', { ascending: true });

      if (error) {
        console.error('Erro ao buscar eventos:', error);
        return;
      }

      if (data) {
        setEventos(data as Evento[]);
      }
    } catch (err) {
      console.error('Erro inesperado:', err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    async function verificarAdminECarregar() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.push('/');
        return;
      }

      const { data: perfil } = await supabase
        .from('perfis')
        .select('is_admin')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!perfil?.is_admin) {
        router.push('/');
        return;
      }

      setIsAdmin(true);
      await fetchEventosFuturos();
    }

    verificarAdminECarregar();
  }, [fetchEventosFuturos, router, supabase]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    if (erro) setErro('');
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLocationChange = (value: string) => {
    if (erro) setErro('');
    if (value === 'Outro') {
      setIsOutroLocal(true);
      setFormData((prev) => ({ ...prev, local: '' }));
    } else {
      setIsOutroLocal(false);
      setFormData((prev) => ({ ...prev, local: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');

    if (!formData.local.trim()) {
      setErro('Selecione ou informe o local do evento antes de salvar.');
      return;
    }

    setSalvando(true);

    const payload = {
      titulo: formData.titulo.trim(),
      data_completa: formData.data_completa,
      local: formData.local.trim(),
      horario: formData.horario,
    };

    try {
      if (editandoId) {
        const { error } = await supabase
          .from('eventos')
          .update(payload)
          .eq('id', editandoId);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('eventos').insert([payload]);

        if (error) throw error;
      }

      setFormData({ titulo: '', data_completa: '', local: '', horario: '' });
      setEditandoId(null);
      setIsOutroLocal(false);
      await fetchEventosFuturos();
    } catch (error) {
      console.error('Erro ao salvar evento:', error);
      setErro('Ocorreu um erro ao salvar o evento. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  const handleEdit = (evento: Evento) => {
    const localAtual = evento.local || '';
    const isOutro = Boolean(localAtual) && !LOCAIS_PADRAO.includes(localAtual);

    setErro('');
    setIsOutroLocal(isOutro);
    setFormData({
      titulo: evento.titulo,
      data_completa: evento.data_completa,
      local: localAtual,
      horario: evento.horario || '',
    });
    setEditandoId(evento.id);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este evento?')) {
      try {
        const { error } = await supabase.from('eventos').delete().eq('id', id);

        if (error) throw error;

        if (editandoId === id) {
          setEditandoId(null);
          setFormData({ titulo: '', data_completa: '', local: '', horario: '' });
          setIsOutroLocal(false);
        }

        await fetchEventosFuturos();
      } catch (error) {
        console.error('Erro ao excluir evento:', error);
        setErro('Ocorreu um erro ao excluir o evento.');
      }
    }
  };

  if (isAdmin === null) return null;

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center space-x-4">
          <BackBttn />
          <h1 className="text-3xl font-bold text-gray-800">
            Gerenciar Eventos
          </h1>
        </div>

        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">
            {editandoId ? 'Editar Evento' : 'Novo Evento'}
          </h2>

          {erro && (
            <div className="mb-4 bg-red-50 text-red-600 p-4 rounded-xl text-sm font-bold flex items-center gap-3">
              <AlertCircle size={20} className="shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col">
                <label className="text-sm font-medium text-gray-600 mb-1">
                  Título do Evento
                </label>
                <input
                  type="text"
                  name="titulo"
                  value={formData.titulo}
                  onChange={handleChange}
                  required
                  className="p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
                  placeholder="Ex: Feira de Adoção"
                />
              </div>
              <div className="flex flex-col">
                <label className="text-sm font-medium text-gray-600 mb-1">
                  Data do Evento
                </label>
                <input
                  type="date"
                  name="data_completa"
                  value={formData.data_completa}
                  onChange={handleChange}
                  required
                  className="p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col">
              {!isOutroLocal ? (
                <CustomSelect
                  label="Local do Evento"
                  value={formData.local}
                  onChange={handleLocationChange}
                  options={OPCOES_LOCAL}
                  placeholder="Selecione um local..."
                />
              ) : (
                <>
                  <label className="text-sm font-bold text-(--color-secondary) ml-1 mb-1">
                    Local do Evento
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      name="local"
                      value={formData.local}
                      onChange={handleChange}
                      required
                      className="p-2 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:outline-none flex-1"
                      placeholder="Digite o novo local"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsOutroLocal(false);
                        setFormData((prev) => ({ ...prev, local: '' }));
                      }}
                      className="px-4 py-3 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium transition"
                    >
                      Voltar à lista
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-600 mb-1">
                Horário do Evento
              </label>
              <input
                type="time"
                name="horario"
                value={formData.horario}
                onChange={handleChange}
                required
                className="p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              {editandoId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditandoId(null);
                    setFormData({
                      titulo: '',
                      data_completa: '',
                      local: '',
                      horario: '',
                    });
                    setIsOutroLocal(false);
                    setErro('');
                  }}
                  className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={salvando}
                className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium shadow-sm transition disabled:opacity-50"
              >
                {salvando
                  ? 'Salvando...'
                  : editandoId
                    ? 'Atualizar Evento'
                    : 'Salvar Evento'}
              </button>
            </div>
          </form>
        </section>

        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">
            Eventos Futuros
          </h2>

          {loading ? (
            <p className="text-gray-500 text-center py-4">Carregando...</p>
          ) : eventos.length === 0 ? (
            <p className="text-gray-500 text-center py-4">
              Nenhum evento futuro cadastrado.
            </p>
          ) : (
            <div className="space-y-4">
              {eventos.map((evento) => (
                <div
                  key={evento.id}
                  className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition shadow-sm bg-white"
                >
                  <div>
                    <h3 className="font-semibold text-lg text-gray-800">
                      {evento.titulo}
                    </h3>
                    <div className="text-sm text-gray-500 mt-1 flex flex-col md:flex-row md:space-x-4">
                      <span>
                        📅{' '}
                        {evento.data_completa
                          ? new Date(evento.data_completa).toLocaleDateString(
                              'pt-BR',
                              { timeZone: 'UTC' },
                            )
                          : ''}
                      </span>
                      {evento.horario && <span>🕒 {evento.horario}</span>}
                      <span>📍 {evento.local}</span>
                    </div>
                  </div>

                  <div className="flex space-x-3 mt-4 md:mt-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(evento)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 rounded-lg shadow-sm transition"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(evento.id)}
                      className="px-4 py-2 text-sm font-medium text-red-600 bg-white border border-red-200 hover:bg-red-50 hover:border-red-300 rounded-lg shadow-sm transition"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
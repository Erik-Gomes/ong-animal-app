"use client";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";

export default function RedefinirSenha() {
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState(""); // Novo estado para confirmação
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();
  const supabase = createClient();

  const handleAtualizarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErro("");

    // Validação: Verifica se as duas senhas são idênticas
    if (novaSenha !== confirmarSenha) {
      setErro("As senhas não coincidem. Tente novamente.");
      setLoading(false);
      return; // Interrompe a execução aqui para não enviar para o Supabase
    }

    // Se passarem pela validação, altera a senha no Supabase
    const { error } = await supabase.auth.updateUser({
      password: novaSenha
    });

    if (error) {
      setErro("Falha ao atualizar a senha. O link pode ter expirado.");
      setLoading(false);
    } else {
      // Senha atualizada com sucesso! Redireciona para o login
      router.push("/login?mensagem=senha-atualizada");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-(--color-background) p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-gray-100">
        <h2 className="mb-6 text-2xl font-black text-(--color-secondary)">Criar Nova Senha</h2>
        
        {erro && (
          <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-600">
            <AlertCircle size={18}/>
            {erro}
          </div>
        )}

        <form onSubmit={handleAtualizarSenha} className="flex flex-col gap-4">
          
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-(--color-secondary)">Nova Senha</label>
            <input 
              type="password" 
              value={novaSenha} 
              onChange={(e) => setNovaSenha(e.target.value)} 
              required 
              minLength={6} 
              className="rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-(--color-primary)" 
            />
          </div>

          {/* NOVO CAMPO: Confirmar Senha */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-(--color-secondary)">Confirmar Nova Senha</label>
            <input 
              type="password" 
              value={confirmarSenha} 
              onChange={(e) => setConfirmarSenha(e.target.value)} 
              required 
              minLength={6} 
              className="rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-(--color-primary)" 
            />
          </div>

          <button 
            type="submit" 
            disabled={loading} 
            className="mt-2 rounded-xl bg-(--color-primary) py-3 font-bold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? "A atualizar..." : "Gravar nova senha"}
          </button>
          
        </form>
      </div>
    </div>
  );
}
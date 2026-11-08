"use client";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function EsqueciSenha() {
  const [email, setEmail] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleRecuperar = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErro("");
    setMensagem("");

    // O Supabase enviará um email com um link mágico que redireciona para a página de trocar senha
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `https://ong-animal-app-erikgomes-projects.vercel.app/redefinir-senha`,
    });

    if (error) {
      setErro("Não foi possível enviar o email de recuperação.");
    } else {
      setMensagem("Verifique a sua caixa de entrada para redefinir a senha.");
      setLoading(false);
      setTimeout(() => {
        router.push("/login");
      }, 3000);
    }
    
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-(--color-background) p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-gray-100">
        <h2 className="mb-6 text-2xl font-black text-(--color-secondary)">Recuperar Senha</h2>
        
        {mensagem && <div className="mb-4 flex items-center gap-2 rounded-xl bg-green-50 p-4 text-sm font-bold text-green-700"><CheckCircle2 size={18}/>{mensagem}</div>}
        {erro && <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-600"><AlertCircle size={18}/>{erro}</div>}

        <form onSubmit={handleRecuperar} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-(--color-secondary)">E-mail cadastrado</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-(--color-primary)" />
          </div>
          <button type="submit" disabled={loading} className="mt-2 rounded-xl bg-(--color-primary) py-3 font-bold text-white hover:opacity-90">
            {loading ? "A enviar..." : "Enviar link de recuperação"}
          </button>
        </form>
      </div>
    </div>
  );
}
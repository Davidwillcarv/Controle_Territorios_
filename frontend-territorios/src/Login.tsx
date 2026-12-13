
import { useState } from "react";
import type { SyntheticEvent } from "react";
import axios from "axios";
import { MapPin, ShieldCheck } from "lucide-react";
import { autenticar } from "./services/api";

interface LoginProps {
  onLoginSucesso: () => void;
}

export function Login({ onLoginSucesso }: LoginProps) {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const handleEntrar = async (e: SyntheticEvent) => {
    e.preventDefault();

    if (carregando) return;

    setErro("");
    setCarregando(true);

    try {
      await autenticar(usuario.trim(), senha);

      setSenha("");
      onLoginSucesso();
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 401
      ) {
        setErro("Usuário ou senha incorretos.");
      } else {
        setErro(
          "Não foi possível acessar o sistema. Tente novamente."
        );
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="ct-login">
      <form
        onSubmit={handleEntrar}
        className="ct-login-card space-y-5"
      >
        <div className="ct-login-logo">
          <MapPin size={30} />
        </div>

        <p className="ct-eyebrow text-center">
          PAINEL DE GESTÃO
        </p>

        <h1 className="text-2xl font-bold text-slate-100 text-center">
          Controle de Territórios
        </h1>

        <p className="text-xs text-slate-400 text-center">
          Digite suas credenciais para acessar
        </p>

        {erro && (
          <p
            role="alert"
            className="text-rose-400 text-sm text-center font-medium bg-rose-950/40 p-2 rounded border border-rose-800"
          >
            {erro}
          </p>
        )}

        <div>
          <label
            htmlFor="usuario"
            className="block text-xs text-slate-400 mb-1"
          >
            Usuário
          </label>

          <input
            id="usuario"
            type="text"
            autoComplete="username"
            required
            disabled={carregando}
            className="w-full p-2 rounded bg-slate-700 text-white border border-slate-600 focus:outline-none focus:border-indigo-500"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor="senha"
            className="block text-xs text-slate-400 mb-1"
          >
            Senha
          </label>

          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            required
            disabled={carregando}
            className="w-full p-2 rounded bg-slate-700 text-white border border-slate-600 focus:outline-none focus:border-indigo-500"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={carregando}
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {carregando ? "Autenticando..." : "Entrar"}
        </button>

        <p className="ct-login-footer">
          <ShieldCheck size={16} /> Acesso restrito
        </p>
      </form>
    </div>
  );
}

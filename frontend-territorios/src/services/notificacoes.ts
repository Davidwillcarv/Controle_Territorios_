
import axios from "axios";
import { toast } from "sonner";

export function notificarErro(
  erro: unknown,
  mensagemPadrao: string
): void {
  if (axios.isAxiosError(erro)) {
    const status = erro.response?.status;
    const mensagem = erro.response?.data?.message;

    if (!erro.response) {
      toast.error("Não foi possível conectar ao servidor.", {
        duration: Infinity,
      });
      return;
    }

    if (status === 401) {
      toast.error("Não autorizado. Verifique sua autenticação.");
      return;
    }

    if (status === 403) {
      toast.error("Operação não autorizada.");
      return;
    }

    if (status === 409) {
      toast.warning(
        typeof mensagem === "string" ? mensagem : mensagemPadrao
      );
      return;
    }

    if (status && status < 500 && typeof mensagem === "string") {
      toast.error(mensagem);
      return;
    }
  }

  toast.error(mensagemPadrao, {
    duration: Infinity,
  });
}

export async function executarOperacao(
  operacao: () => Promise<unknown>,
  mensagemSucesso: string,
  mensagemErro: string
): Promise<boolean> {
  try {
    await operacao();
    toast.success(mensagemSucesso);
    return true;
  } catch (erro) {
    notificarErro(erro, mensagemErro);
    return false;
  }
}

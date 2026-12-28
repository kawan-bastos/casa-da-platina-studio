import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';

export const ContextoConfirmacao = createContext<(texto: string) => Promise<boolean>>(
  async () => false,
);
export const usarConfirmacao = () => useContext(ContextoConfirmacao);

export function Dialogo({ titulo, fechar, children }: { titulo: string; fechar: () => void; children: ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const elemento = dialogo.current;
    elemento?.showModal();
    return () => elemento?.close();
  }, []);
  return (
    <dialog ref={dialogo} aria-labelledby="titulo-dialogo" onCancel={(evento) => { evento.preventDefault(); fechar(); }}>
      <h2 id="titulo-dialogo">{titulo}</h2>
      {children}
    </dialog>
  );
}

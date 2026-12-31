import { useState } from 'react';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { emDesktop, salvarIntercambio } from '../nativo/arquivos.ts';

export function ExportarJson({ tipo, gerar, fechar }: {
  tipo: Parameters<typeof salvarIntercambio>[1];
  gerar: () => { conteudo: string; avisos: string[] } | Promise<{ conteudo: string; avisos: string[] }>;
  fechar: () => void;
}) {
  const [ocupado, ocupar] = useState(false);
  const [mensagem, informar] = useState('');
  const [erro, avisar] = useState('');
  const [avisos, listar] = useState<string[]>([]);
  async function exportar(copiar: boolean) {
    ocupar(true);
    informar('');
    avisar('');
    listar([]);
    try {
      const resultado = await gerar();
      listar(resultado.avisos);
      if (copiar) {
        await navigator.clipboard.writeText(resultado.conteudo);
        informar('JSON copiado.');
      } else {
        const caminho = await salvarIntercambio(resultado.conteudo, tipo);
        if (caminho) informar('Arquivo salvo em ' + caminho);
      }
    } catch (erro) { avisar(mensagemDeErro(erro)); }
    finally { ocupar(false); }
  }
  return <>
      {erro && <p className="texto-erro" role="alert">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      {avisos.map((a, i) => <small key={i}>{a}</small>)}
      <div className="acoes-dialogo">
        <button className="botao" onClick={fechar}>Fechar</button>
        <button className="botao" disabled={ocupado} onClick={() => exportar(true)}>Copiar JSON</button>
        <button className="botao principal" disabled={!emDesktop || ocupado} onClick={() => exportar(false)}>Salvar arquivo JSON</button>
      </div>
  </>;
}

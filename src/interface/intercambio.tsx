import { useState, type ReactNode } from 'react';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { emDesktop, selecionarArquivo } from '../nativo/arquivos.ts';
import { Dialogo } from './dialogo.tsx';

export function Pagina<T>({ lista, render }: { lista: T[]; render: (item: T) => ReactNode }) {
  const [pagina, paginar] = useState(0);
  const inicio = Math.min(pagina, Math.max(0, Math.ceil(lista.length / 40) - 1)) * 40;
  return <>
    {lista.slice(inicio, inicio + 40).map(render)}
    {lista.length > 40 && <div className="linha-acao">
      <small>{inicio + 1}–{Math.min(inicio + 40, lista.length)} de {lista.length}</small>
      <button className="botao" disabled={!inicio} onClick={() => paginar(inicio / 40 - 1)}>Anteriores</button>
      <button className="botao" disabled={inicio + 40 >= lista.length} onClick={() => paginar(inicio / 40 + 1)}>Próximas</button>
    </div>}
  </>;
}

export function ImportarJson<T>({ tipo, ler, fechar, revisarLote }: {
  tipo: string; ler: (conteudo: string) => T; fechar: () => void;
  revisarLote: (lote: T, voltar: () => void) => ReactNode;
}) {
  const [conteudo, definir] = useState('');
  const [lote, revisar] = useState<T>();
  const [ocupado, ocupar] = useState(false);
  const [erro, avisar] = useState('');
  function analisar(json: string) {
    avisar('');
    definir(json);
    try { revisar(ler(json)); }
    catch (erro) { avisar(mensagemDeErro(erro)); }
  }
  async function abrir() {
    ocupar(true);
    try {
      const arquivo = await selecionarArquivo();
      if (arquivo) analisar(arquivo.texto);
    } catch (erro) { avisar(mensagemDeErro(erro)); }
    finally { ocupar(false); }
  }
  return <Dialogo titulo={'Importar ' + tipo} fechar={fechar}>
    {lote ? revisarLote(lote, () => revisar(undefined)) :
      <div className="formulario-dialogo">
        <button className="botao" disabled={!emDesktop || ocupado} onClick={abrir}>Selecionar arquivo JSON</button>
        <label>Ou cole o JSON {tipo === 'informações' ? 'das informações' : tipo === 'marcadores' ? 'dos marcadores' : 'do ' + tipo}
          <textarea rows={10} disabled={ocupado} value={conteudo} onChange={e => definir(e.currentTarget.value)} />
        </label>
        {erro && <p className="texto-erro" role="alert">{erro}</p>}
        <button className="botao principal" disabled={ocupado || !conteudo.trim()} onClick={() => analisar(conteudo)}>Analisar JSON</button>
      </div>}
    <div className="acoes-dialogo"><button className="botao" onClick={fechar}>Fechar</button></div>
  </Dialogo>;
}

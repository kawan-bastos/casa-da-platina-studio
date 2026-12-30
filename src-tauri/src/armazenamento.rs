use crate::arquivos::{self, ArquivoLido, LIMITE_PROJETO};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs::{self, File, OpenOptions};
use std::io::{self, BufRead, BufReader, Read};
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

const MAX_RECENTES: usize = 12;
const MAX_HISTORICO: usize = 24;
const MAX_POR_PROJETO: usize = 6;
const MAX_BYTES_HISTORICO: u64 = 512 * 1024 * 1024;
const INTERVALO_SNAPSHOT: u64 = 10 * 60 * 1000;
const LIMITE_METADADOS: u64 = 64 * 1024;

#[derive(Clone, Serialize, Deserialize)]
pub struct Metadados {
    titulo: String,
    data: u64,
    caminho: Option<PathBuf>,
}

#[derive(Serialize)]
pub struct Registro {
    id: String,
    #[serde(flatten)]
    dados: Metadados,
}

#[derive(Serialize)]
pub struct Recente {
    #[serde(flatten)]
    dados: Metadados,
    disponivel: bool,
}

#[derive(Serialize)]
pub struct Inicio {
    recentes: Vec<Recente>,
    recuperacoes: Vec<Registro>,
    invalidas: usize,
}

#[derive(Serialize)]
pub struct ProjetoAberto {
    arquivo: ArquivoLido,
    caminho: Option<PathBuf>,
}

#[derive(Serialize)]
pub struct Gravacao {
    caminho: PathBuf,
    aviso: Option<String>,
}

#[derive(Default)]
struct Sessao {
    destino: Option<(PathBuf, String)>,
    origem_recuperada: Option<PathBuf>,
}

pub struct Armazenamento {
    raiz: PathBuf,
    _bloqueio: File,
    sessoes: HashMap<String, Sessao>,
}

fn agora() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

fn validar_id(id: &str) -> Result<(), String> {
    if id.len() == 36
        && id.bytes().enumerate().all(|(pos, c)| match pos {
            8 | 13 | 18 | 23 => c == b'-',
            _ => c.is_ascii_digit() || (b'a'..=b'f').contains(&c),
        })
    {
        Ok(())
    } else {
        Err("Identificador de sessão inválido.".into())
    }
}

fn ids_da_pasta(pasta: &Path) -> impl Iterator<Item = (String, PathBuf)> {
    fs::read_dir(pasta)
        .into_iter()
        .flatten()
        .filter_map(|item| {
            let item = item.ok()?;
            let caminho = item.path();
            let id = caminho.file_stem()?.to_str()?;
            (caminho.extension()? == "registro" && item.file_type().ok()?.is_file())
                .then(|| (id.to_owned(), caminho.clone()))
        })
}

fn titulo_curto(titulo: &str) -> String {
    titulo.chars().take(300).collect()
}

fn ler_registro(caminho: &Path) -> Result<(Metadados, BufReader<File>), String> {
    let info = fs::symlink_metadata(caminho).map_err(|erro| erro.to_string())?;
    if !info.is_file() || info.len() > LIMITE_PROJETO + LIMITE_METADADOS {
        return Err("Registro local inválido.".into());
    }
    let mut leitor = BufReader::new(File::open(caminho).map_err(|erro| erro.to_string())?);
    let mut linha = String::new();
    leitor
        .by_ref()
        .take(LIMITE_METADADOS)
        .read_line(&mut linha)
        .map_err(|erro| erro.to_string())?;
    if !linha.ends_with('\n') {
        return Err("Metadados locais inválidos.".into());
    }
    let dados = serde_json::from_str(&linha).map_err(|_| "Metadados locais inválidos.")?;
    Ok((dados, leitor))
}

fn ler_conteudo(leitor: BufReader<File>) -> Result<String, String> {
    let mut texto = String::new();
    leitor
        .take(LIMITE_PROJETO + 1)
        .read_to_string(&mut texto)
        .map_err(|erro| erro.to_string())?;
    arquivos::validar_projeto(&texto)?;
    Ok(texto)
}

fn gravar_registro(
    caminho: &Path,
    dados: &Metadados,
    texto: &str,
    substituir: bool,
) -> Result<(), String> {
    let json = serde_json::to_vec(dados).map_err(|erro| erro.to_string())?;
    if json.len() as u64 + 1 > LIMITE_METADADOS {
        return Err("Os metadados da gravação excedem o limite.".into());
    }
    arquivos::gravar_atomico(caminho, &[&json, b"\n", texto.as_bytes()], || {
        Ok(substituir)
    })
}

fn remover(caminho: &Path) -> Result<(), String> {
    match fs::remove_file(caminho) {
        Ok(()) => Ok(()),
        Err(erro) if erro.kind() == io::ErrorKind::NotFound => Ok(()),
        Err(erro) => Err(format!("Não foi possível remover a cópia local. {erro}")),
    }
}

impl Armazenamento {
    pub fn preferencia_editorial(&self) -> PathBuf {
        self.raiz.join("visualizacao-editorial.json")
    }

    pub fn abrir(raiz: &Path) -> Result<Self, String> {
        fs::create_dir_all(raiz).map_err(|erro| erro.to_string())?;
        let raiz = raiz.canonicalize().map_err(|erro| erro.to_string())?;
        let bloqueio = OpenOptions::new()
            .read(true)
            .write(true)
            .create(true)
            .truncate(false)
            .open(raiz.join("sessao.lock"))
            .map_err(|erro| erro.to_string())?;
        bloqueio
            .try_lock()
            .map_err(|erro| format!("O armazenamento do Studio está em uso. {erro}"))?;
        for subpasta in ["recuperacao", "historico"] {
            let pasta = raiz.join(subpasta);
            fs::create_dir_all(&pasta).map_err(|erro| erro.to_string())?;
            // Com o bloqueio exclusivo, temporários privados de um processo interrompido são sobras.
            for item in fs::read_dir(pasta).into_iter().flatten().flatten() {
                if item
                    .file_name()
                    .to_string_lossy()
                    .starts_with(".studio-gravacao-")
                {
                    let _ = remover(&item.path());
                }
            }
        }
        Ok(Self {
            raiz,
            _bloqueio: bloqueio,
            sessoes: HashMap::new(),
        })
    }

    fn recuperacao(&self, id: &str) -> Result<PathBuf, String> {
        validar_id(id)?;
        Ok(self.raiz.join("recuperacao").join(format!("{id}.registro")))
    }

    fn caminho_de_projeto(&self, caminho: &Path) -> Result<PathBuf, String> {
        arquivos::validar_extensao(caminho)?;
        let nome = caminho.file_name().ok_or("Selecione um nome de projeto.")?;
        let pasta = caminho
            .parent()
            .ok_or("Selecione a pasta do projeto.")?
            .canonicalize()
            .map_err(|erro| format!("A pasta do projeto está indisponível. {erro}"))?;
        if pasta.starts_with(&self.raiz) {
            return Err("Escolha uma pasta fora do armazenamento privado do Studio.".into());
        }
        #[cfg(windows)]
        {
            use std::path::{Component, Prefix};
            if !matches!(pasta.components().next(), Some(Component::Prefix(prefixo))
                if matches!(prefixo.kind(), Prefix::Disk(_) | Prefix::VerbatimDisk(_)))
                || nome.to_string_lossy().contains(':')
            {
                return Err("Selecione um arquivo em um disco local do Windows.".into());
            }
        }
        let caminho = pasta.join(nome);
        if fs::symlink_metadata(&caminho).is_ok_and(|dados| !dados.is_file() || dados.is_symlink())
        {
            return Err("Selecione um arquivo de projeto regular do Studio.".into());
        }
        // Resolve a grafia do caminho existente para compartilhar a entrada de histórico.
        Ok(caminho.canonicalize().unwrap_or(caminho))
    }

    pub fn abrir_projeto(&mut self, id: &str, caminho: &Path) -> Result<ProjetoAberto, String> {
        validar_id(id)?;
        let caminho = self.caminho_de_projeto(caminho)?;
        let arquivo = arquivos::ler(&caminho, true)?;
        self.sessoes.insert(
            id.to_owned(),
            Sessao {
                destino: Some((caminho.clone(), arquivo.texto.clone())),
                ..Sessao::default()
            },
        );
        Ok(ProjetoAberto {
            arquivo,
            caminho: Some(caminho),
        })
    }

    pub fn gravar_recuperacao(
        &mut self,
        id: &str,
        titulo: &str,
        texto: &str,
    ) -> Result<(), String> {
        let caminho = self.recuperacao(id)?;
        arquivos::validar_projeto(texto)?;
        let sessao = self.sessoes.entry(id.to_owned()).or_default();
        let dados = Metadados {
            titulo: titulo_curto(titulo),
            data: agora(),
            caminho: sessao
                .destino
                .as_ref()
                .map(|(caminho, _)| caminho.clone())
                .or_else(|| sessao.origem_recuperada.clone()),
        };
        gravar_registro(&caminho, &dados, texto, true)
    }

    pub fn recuperar(&mut self, id: &str) -> Result<ProjetoAberto, String> {
        let (dados, leitor) = ler_registro(&self.recuperacao(id)?)?;
        let texto = ler_conteudo(leitor)?;
        self.sessoes.insert(
            id.to_owned(),
            Sessao {
                origem_recuperada: dados.caminho,
                destino: None,
            },
        );
        Ok(ProjetoAberto {
            arquivo: ArquivoLido {
                nome: dados.titulo,
                texto,
            },
            caminho: None,
        })
    }

    pub fn abrir_original(&mut self, recuperacao: &str, id: &str) -> Result<ProjetoAberto, String> {
        let (dados, _) = ler_registro(&self.recuperacao(recuperacao)?)?;
        let caminho = dados
            .caminho
            .ok_or("Este rascunho ainda não tem um arquivo de projeto.")?;
        self.abrir_projeto(id, &caminho)
    }

    pub fn encerrar(&mut self, id: &str, descartar: bool) -> Result<(), String> {
        let caminho = self.recuperacao(id)?;
        if descartar {
            remover(&caminho)?;
        }
        self.sessoes.remove(id);
        Ok(())
    }

    pub fn gravar_projeto(
        &mut self,
        id: &str,
        titulo: &str,
        texto: String,
        escolhido: Option<&Path>,
        automatico: bool,
    ) -> Result<Gravacao, String> {
        let recuperacao = self.recuperacao(id)?;
        arquivos::validar_projeto(&texto)?;
        let destino = self
            .sessoes
            .get(id)
            .and_then(|sessao| sessao.destino.as_ref());
        let escolhido = escolhido
            .map(|caminho| self.caminho_de_projeto(caminho))
            .transpose()?;
        let caminho = escolhido
            .as_ref()
            .or_else(|| destino.map(|(caminho, _)| caminho))
            .ok_or("Escolha onde salvar o projeto.")?
            .clone();
        let novo_anterior;
        let anterior = match destino {
            Some((aberto, anterior)) if *aberto == caminho => Some(anterior.as_str()),
            _ if escolhido.is_some() => {
                novo_anterior = arquivos::ler_destino(&caminho)?;
                novo_anterior.as_deref()
            }
            _ => return Err("O destino do projeto não está disponível.".into()),
        };
        if let Some(anterior) = anterior.filter(|anterior| *anterior != texto) {
            self.salvar_snapshot(&caminho, titulo, anterior, !automatico)?;
        }
        // Verifica também quando o texto não mudou: o arquivo pode ter sido movido ou alterado.
        if anterior != Some(&texto) || arquivos::ler_destino(&caminho)?.as_deref() != anterior {
            arquivos::salvar(&caminho, &texto, anterior)?;
        }
        self.sessoes.entry(id.to_owned()).or_default().destino = Some((caminho.clone(), texto));
        let aviso = remover(&recuperacao).err();
        Ok(Gravacao { caminho, aviso })
    }

    fn recentes(&self) -> Vec<Metadados> {
        arquivos::ler_texto(
            &self.raiz.join("recentes.json"),
            LIMITE_METADADOS * MAX_RECENTES as u64,
        )
        .ok()
        .and_then(|texto| serde_json::from_str(&texto).ok())
        .unwrap_or_default()
    }

    fn gravar_recentes(&self, recentes: &[Metadados]) -> Result<(), String> {
        let caminho = self.raiz.join("recentes.json");
        let json = serde_json::to_vec(recentes).map_err(|erro| erro.to_string())?;
        arquivos::gravar_atomico(&caminho, &[&json], || Ok(true))
    }

    pub fn registrar_recente(
        &self,
        id: &str,
        titulo: &str,
        anterior: Option<&Path>,
    ) -> Result<(), String> {
        let (caminho, _) = self
            .sessoes
            .get(id)
            .and_then(|sessao| sessao.destino.as_ref())
            .ok_or("Abra um projeto antes de adicioná-lo aos recentes.")?;
        let mut recentes = self.recentes();
        recentes.retain(|item| {
            item.caminho.as_ref() != Some(caminho) && item.caminho.as_deref() != anterior
        });
        recentes.insert(
            0,
            Metadados {
                titulo: titulo_curto(titulo),
                data: agora(),
                caminho: Some(caminho.clone()),
            },
        );
        recentes.truncate(MAX_RECENTES);
        self.gravar_recentes(&recentes)
    }

    pub fn abrir_recente(&mut self, id: &str, caminho: &Path) -> Result<ProjetoAberto, String> {
        if !self
            .recentes()
            .iter()
            .any(|item| item.caminho.as_deref() == Some(caminho))
        {
            return Err("O arquivo não está na lista de recentes.".into());
        }
        self.abrir_projeto(id, caminho)
            .map_err(|erro| format!("Não foi possível abrir o projeto recente. {erro}"))
    }

    pub fn remover_recente(&self, caminho: Option<&Path>) -> Result<(), String> {
        let mut recentes = self.recentes();
        recentes.retain(|item| caminho.is_some() && item.caminho.as_deref() != caminho);
        self.gravar_recentes(&recentes)
    }

    pub fn inicio(&self) -> Inicio {
        let recentes = self
            .recentes()
            .into_iter()
            .filter_map(|dados| {
                let caminho = dados.caminho.as_ref()?;
                Some(Recente {
                    disponivel: caminho.is_file(),
                    dados,
                })
            })
            .collect();
        let mut recuperacoes = Vec::new();
        let mut invalidas = 0;
        for (id, caminho) in ids_da_pasta(&self.raiz.join("recuperacao")) {
            let registro = validar_id(&id)
                .and_then(|()| ler_registro(&caminho))
                .and_then(|(dados, leitor)| Ok((dados, ler_conteudo(leitor)?)));
            match registro {
                Ok((dados, texto)) => {
                    // Uma interrupção pode ocorrer entre publicar o projeto e remover o registro.
                    let coincide = dados
                        .caminho
                        .as_deref()
                        .and_then(|origem| self.caminho_de_projeto(origem).ok())
                        .and_then(|origem| arquivos::ler_destino(&origem).ok().flatten())
                        .is_some_and(|original| original == texto);
                    if coincide {
                        let _ = remover(&caminho);
                    } else {
                        recuperacoes.push(Registro { id, dados });
                    }
                }
                Err(_) => invalidas += 1,
            }
        }
        recuperacoes.sort_by_key(|item| std::cmp::Reverse(item.dados.data));
        Inicio {
            recentes,
            recuperacoes,
            invalidas,
        }
    }

    fn registros_do_historico(&self) -> Vec<(Registro, PathBuf, u64)> {
        let mut itens: Vec<_> = ids_da_pasta(&self.raiz.join("historico"))
            .filter_map(|(id, caminho)| {
                let (dados, _) = ler_registro(&caminho).ok()?;
                let bytes = fs::metadata(&caminho).ok()?.len();
                Some((Registro { id, dados }, caminho, bytes))
            })
            .collect();
        itens.sort_by(|a, b| (b.0.dados.data, &b.0.id).cmp(&(a.0.dados.data, &a.0.id)));
        itens
    }

    fn salvar_snapshot(
        &self,
        caminho: &Path,
        titulo: &str,
        texto: &str,
        forcar: bool,
    ) -> Result<(), String> {
        let data = agora();
        let itens = self.registros_do_historico();
        if let Some((ultimo, arquivo, _)) = itens
            .iter()
            .find(|(item, _, _)| item.dados.caminho.as_deref() == Some(caminho))
        {
            if !forcar && data.saturating_sub(ultimo.dados.data) < INTERVALO_SNAPSHOT {
                return Ok(());
            }
            if ler_registro(arquivo)
                .and_then(|(_, leitor)| ler_conteudo(leitor))
                .is_ok_and(|anterior| anterior == texto)
            {
                return Ok(());
            }
        }
        let pasta = self.raiz.join("historico");
        for sequencia in 0..=MAX_HISTORICO {
            let arquivo = pasta.join(format!("{data:016}-{sequencia:03}.registro"));
            if arquivo.exists() {
                continue;
            }
            let dados = Metadados {
                titulo: titulo_curto(titulo),
                data,
                caminho: Some(caminho.to_owned()),
            };
            gravar_registro(&arquivo, &dados, texto, false)?;
            // Mantém a versão recém-gravada mesmo se o relógio local tiver recuado.
            let mut bytes = fs::metadata(&arquivo)
                .map_err(|erro| erro.to_string())?
                .len();
            let mut total = 1;
            let mut por_projeto = HashMap::from([(caminho.to_owned(), 1)]);
            for (item, arquivo, tamanho) in itens {
                let quantidade = por_projeto
                    .entry(item.dados.caminho.unwrap_or_default())
                    .or_default();
                if total >= MAX_HISTORICO
                    || *quantidade >= MAX_POR_PROJETO
                    || bytes + tamanho > MAX_BYTES_HISTORICO
                {
                    remover(&arquivo)?;
                } else {
                    *quantidade += 1;
                    total += 1;
                    bytes += tamanho;
                }
            }
            return Ok(());
        }
        Err("Não foi possível identificar o snapshot.".into())
    }

    fn destino(&self, id: &str) -> Result<&Path, String> {
        self.sessoes
            .get(id)
            .and_then(|sessao| sessao.destino.as_ref())
            .map(|(caminho, _)| caminho.as_path())
            .ok_or_else(|| "Salve o projeto para usar o histórico.".into())
    }

    pub fn historico(&self, id: &str) -> Result<Vec<Registro>, String> {
        let destino = self.destino(id)?;
        Ok(self
            .registros_do_historico()
            .into_iter()
            .map(|(item, _, _)| item)
            .filter(|item| item.dados.caminho.as_deref() == Some(destino))
            .collect())
    }

    pub fn restaurar(
        &self,
        id: &str,
        snapshot: &str,
        titulo: &str,
        atual: &str,
    ) -> Result<String, String> {
        let destino = self.destino(id)?;
        let (_, arquivo, _) = self
            .registros_do_historico()
            .into_iter()
            .find(|(item, _, _)| {
                item.id == snapshot && item.dados.caminho.as_deref() == Some(destino)
            })
            .ok_or("Esta versão não está disponível no histórico do projeto.")?;
        let (_, leitor) = ler_registro(&arquivo)?;
        let texto = ler_conteudo(leitor)?;
        arquivos::validar_projeto(atual)?;
        self.salvar_snapshot(destino, titulo, atual, true)?;
        Ok(texto)
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    const SESSAO: &str = "01234567-89ab-4def-8123-456789abcdef";
    const OUTRA: &str = "01234567-89ab-4def-8123-456789abcdee";
    // Formato 1, como gravado pela 0.1.0. Os dados incluem tokens fora da precisão de Number.
    const PROJETO: &str = r#"{"formato":"casa-da-platina-studio","versaoProjeto":1,"revisaoContrato":"b6020645d944047829c8f04c8f45bf6b5e5da891","tipo":"guia","rascunho":{"guia":{"ficha":{"descricao":"Base","edicoes":[{"steam":{"conquistas":{"a":"SteamA"}}}]},"futuro":[1e400,9007199254740993,-0]},"catalogo":{"id":"teste"},"mapa":{"mapa":{"versao":"1.0.0"}}},"original":{"guia":{"ficha":{}}},"futuro":{"ordenacao":[3,1,2]}}"#;

    #[test]
    fn impede_segunda_instancia_e_destinos_fora_do_fluxo_autorizado() {
        let pasta = tempfile::tempdir().unwrap();
        let raiz = pasta.path().join("privado");
        let mut dados = Armazenamento::abrir(&raiz).unwrap();
        assert!(Armazenamento::abrir(&raiz).is_err());
        assert!(dados
            .gravar_recuperacao("../fora", "Teste", PROJETO)
            .is_err());
        assert!(dados
            .abrir_recente(SESSAO, &pasta.path().join("guia.platina-studio"))
            .is_err());
        let privado = raiz.join("historico").join("teste.platina-studio");
        let indisponivel = pasta.path().join("ausente").join("teste.platina-studio");
        for caminho in [&privado, &indisponivel] {
            assert!(dados
                .gravar_projeto(SESSAO, "Teste", PROJETO.into(), Some(caminho), false)
                .is_err());
            assert!(!caminho.exists());
        }
        drop(dados);
        assert!(Armazenamento::abrir(&raiz).is_ok());
    }

    #[test]
    fn interrompe_gravacoes_em_processo_separado() {
        const TESTE: &str = "armazenamento::testes::interrompe_gravacoes_em_processo_separado";
        let novo = PROJETO.replace("Base", "Nova revisão");
        if let Ok(corte) = std::env::var("STUDIO_TESTE_CORTE") {
            let mut dados = Armazenamento::abrir(Path::new("privado")).unwrap();
            dados
                .abrir_projeto(
                    SESSAO,
                    &std::env::current_dir().unwrap().join("guia.platina-studio"),
                )
                .unwrap();
            match corte.as_str() {
                "recuperacao" => {
                    arquivos::ensaio::CORTE.set(Some("parcial"));
                    dados.gravar_recuperacao(SESSAO, "Teste", &novo).unwrap();
                }
                etapa => {
                    dados.gravar_recuperacao(SESSAO, "Teste", &novo).unwrap();
                    dados
                        .salvar_snapshot(dados.destino(SESSAO).unwrap(), "Teste", PROJETO, true)
                        .unwrap();
                    let etapa = ["antes", "parcial", "escrito", "verificado", "publicado"]
                        .into_iter()
                        .find(|p| *p == etapa)
                        .unwrap();
                    arquivos::ensaio::CORTE.set(Some(etapa));
                    dados
                        .gravar_projeto(SESSAO, "Teste", novo, None, false)
                        .unwrap();
                }
            }
            panic!("O processo deveria ter sido interrompido");
        }
        for etapa in [
            "recuperacao",
            "antes",
            "parcial",
            "escrito",
            "verificado",
            "publicado",
        ] {
            let pasta = tempfile::tempdir().unwrap();
            let caminho = pasta.path().join("guia.platina-studio");
            let raiz = pasta.path().join("privado");
            fs::write(&caminho, PROJETO).unwrap();
            let anterior = PROJETO.replace("Base", "Rascunho anterior");
            let mut dados = Armazenamento::abrir(&raiz).unwrap();
            dados.abrir_projeto(SESSAO, &caminho).unwrap();
            dados
                .gravar_recuperacao(SESSAO, "Teste", &anterior)
                .unwrap();
            drop(dados);
            let estado = std::process::Command::new(std::env::current_exe().unwrap())
                .args(["--exact", TESTE])
                .current_dir(pasta.path())
                .env("STUDIO_TESTE_CORTE", etapa)
                .status()
                .unwrap();
            assert_eq!(estado.code(), Some(73), "{etapa}");
            let mut reiniciado = Armazenamento::abrir(&raiz).unwrap();
            let inicio = reiniciado.inicio();
            assert_eq!(inicio.invalidas, 0);
            let publicado = etapa == "publicado";
            let esperado = if publicado { &novo } else { PROJETO };
            assert_eq!(fs::read_to_string(&caminho).unwrap(), esperado);
            assert_eq!(inicio.recuperacoes.len(), usize::from(!publicado));
            assert_eq!(
                fs::read_dir(raiz.join("recuperacao")).unwrap().count(),
                usize::from(!publicado)
            );
            if !publicado {
                let copia = reiniciado.recuperar(SESSAO).unwrap();
                assert_eq!(
                    copia.arquivo.texto,
                    if etapa == "recuperacao" {
                        anterior.as_str()
                    } else {
                        novo.as_str()
                    }
                );
                assert!(copia.caminho.is_none());
                assert_eq!(
                    reiniciado
                        .abrir_original(SESSAO, OUTRA)
                        .unwrap()
                        .arquivo
                        .texto,
                    PROJETO
                );
            } else {
                reiniciado.abrir_projeto(OUTRA, &caminho).unwrap();
            }
            let historico = reiniciado.historico(OUTRA).unwrap();
            assert_eq!(historico.len(), usize::from(etapa != "recuperacao"));
            if let Some(item) = historico.first() {
                assert_eq!(
                    reiniciado
                        .restaurar(OUTRA, &item.id, "Teste", esperado)
                        .unwrap(),
                    PROJETO
                );
            }
            println!("Interrupção em {etapa}: destino, recuperação e histórico conferidos");
        }
    }

    #[test]
    fn falha_de_sincronizacao_preserva_destino_e_recuperacao() {
        let pasta = tempfile::tempdir().unwrap();
        let caminho = pasta.path().join("guia.platina-studio");
        fs::write(&caminho, PROJETO).unwrap();
        let mut dados = Armazenamento::abrir(&pasta.path().join("privado")).unwrap();
        dados.abrir_projeto(SESSAO, &caminho).unwrap();
        let novo = PROJETO.replace("Base", "Nova revisão");
        dados.gravar_recuperacao(SESSAO, "Teste", &novo).unwrap();
        dados
            .salvar_snapshot(dados.destino(SESSAO).unwrap(), "Teste", PROJETO, true)
            .unwrap();
        arquivos::ensaio::CORTE.set(Some("sincronizacao"));
        let resultado = dados.gravar_projeto(SESSAO, "Teste", novo.clone(), None, false);
        arquivos::ensaio::CORTE.set(None);
        assert!(matches!(resultado, Err(erro) if erro.contains("sincronização")));
        assert_eq!(fs::read_to_string(&caminho).unwrap(), PROJETO);
        assert_eq!(fs::read_dir(pasta.path()).unwrap().count(), 2);
        assert_eq!(dados.recuperar(SESSAO).unwrap().arquivo.texto, novo);
    }

    #[test]
    fn reabre_sem_apagar_registros_validos_apos_interrupcao() {
        let pasta = tempfile::tempdir().unwrap();
        let mut dados = Armazenamento::abrir(pasta.path()).unwrap();
        dados.gravar_recuperacao(SESSAO, "Teste", PROJETO).unwrap();
        let temporario = pasta
            .path()
            .join("recuperacao/.studio-gravacao-interrompida");
        fs::write(&temporario, "{").unwrap();
        drop(dados);
        let mut dados = Armazenamento::abrir(pasta.path()).unwrap();
        assert!(!temporario.exists());
        assert_eq!(dados.recuperar(SESSAO).unwrap().arquivo.texto, PROJETO);
    }

    #[test]
    fn reabre_rascunho_depois_de_interrupcao_e_descarta_somente_a_copia() {
        let pasta = tempfile::tempdir().unwrap();
        let mut dados = Armazenamento::abrir(pasta.path()).unwrap();
        dados.gravar_recuperacao(SESSAO, "Teste", PROJETO).unwrap();
        assert!(Armazenamento::abrir(pasta.path()).is_err());
        // A sessão desaparece como em uma nova execução, sem limpar o registro.
        drop(dados);
        let mut reiniciado = Armazenamento::abrir(pasta.path()).unwrap();
        let inicio = reiniciado.inicio();
        assert_eq!(inicio.recuperacoes.len(), 1);
        assert_eq!(inicio.recuperacoes[0].dados.titulo, "Teste");
        assert!(inicio.recuperacoes[0].dados.caminho.is_none());
        let recuperado = reiniciado.recuperar(SESSAO).unwrap();
        assert_eq!(recuperado.arquivo.texto, PROJETO);
        assert!(recuperado.caminho.is_none());
        reiniciado.encerrar(SESSAO, false).unwrap();
        assert_eq!(reiniciado.inicio().recuperacoes.len(), 1);
        reiniciado.encerrar(SESSAO, true).unwrap();
        assert!(reiniciado.inicio().recuperacoes.is_empty());
    }

    #[test]
    fn falha_ao_substituir_preserva_o_projeto_e_permite_abrir_a_ultima_versao() {
        let pasta = tempfile::tempdir().unwrap();
        let caminho = pasta.path().join("teste.platina-studio");
        let raiz = pasta.path().join("privado");
        fs::write(&caminho, PROJETO).unwrap();
        let mut dados = Armazenamento::abrir(&raiz).unwrap();
        assert_eq!(
            dados.abrir_projeto(SESSAO, &caminho).unwrap().arquivo.texto,
            PROJETO
        );
        let local = PROJETO.replace("Base", "Alteração local");
        let externo = PROJETO.replace("Base", "Alteração externa");
        dados.gravar_recuperacao(SESSAO, "Teste", &local).unwrap();
        fs::write(&caminho, &externo).unwrap();
        assert!(dados
            .gravar_projeto(SESSAO, "Teste", local.clone(), None, true)
            .is_err());
        assert_eq!(fs::read_to_string(&caminho).unwrap(), externo);

        drop(dados);
        let mut reiniciado = Armazenamento::abrir(&raiz).unwrap();
        assert!(reiniciado.inicio().recuperacoes[0].dados.caminho.is_some());
        assert_eq!(
            reiniciado
                .abrir_original(SESSAO, OUTRA)
                .unwrap()
                .arquivo
                .texto,
            externo
        );
        assert_eq!(reiniciado.recuperar(SESSAO).unwrap().arquivo.texto, local);
        assert!(reiniciado
            .gravar_projeto(SESSAO, "Teste", local, None, true)
            .is_err());
        reiniciado.encerrar(SESSAO, true).unwrap();
        assert_eq!(fs::read_to_string(&caminho).unwrap(), externo);
    }

    #[test]
    fn ignora_recuperacao_corrompida_e_copia_ja_publicada() {
        let pasta = tempfile::tempdir().unwrap();
        let caminho = pasta.path().join("teste.platina-studio");
        let raiz = pasta.path().join("privado");
        fs::write(&caminho, PROJETO).unwrap();
        let mut dados = Armazenamento::abrir(&raiz).unwrap();
        dados.abrir_projeto(SESSAO, &caminho).unwrap();
        dados
            .gravar_recuperacao(SESSAO, "Igual ao salvo", PROJETO)
            .unwrap();
        let truncado = dados.recuperacao(OUTRA).unwrap();
        fs::write(&truncado, "{").unwrap();
        let incompleto = dados
            .recuperacao("01234567-89ab-4def-8123-456789abcded")
            .unwrap();
        let (metadados, _) = ler_registro(&dados.recuperacao(SESSAO).unwrap()).unwrap();
        gravar_registro(&incompleto, &metadados, &PROJETO.replace(r#""ficha":{"descricao":"Base","edicoes":[{"steam":{"conquistas":{"a":"SteamA"}}}]}"#, r#""campoInesperado":{}"#), true).unwrap();
        dados
            .gravar_recuperacao("01234567-89ab-4def-8123-456789abcdec", "Íntegro", PROJETO)
            .unwrap();
        drop(dados);

        let reiniciado = Armazenamento::abrir(&raiz).unwrap();
        let inicio = reiniciado.inicio();
        assert_eq!(inicio.invalidas, 2);
        assert_eq!(inicio.recuperacoes.len(), 1);
        assert_eq!(inicio.recuperacoes[0].dados.titulo, "Íntegro");
        assert!(!reiniciado.recuperacao(SESSAO).unwrap().exists());
    }

    #[test]
    fn detecta_recente_movido_e_atualiza_a_lista_sem_apagar_arquivos() {
        let pasta = tempfile::tempdir().unwrap();
        let antigo = pasta.path().join("antigo.platina-studio");
        let novo = pasta.path().join("novo.platina-studio");
        let mut dados = Armazenamento::abrir(&pasta.path().join("privado")).unwrap();
        fs::write(&antigo, PROJETO).unwrap();
        let caminho = dados
            .abrir_projeto(SESSAO, &antigo)
            .unwrap()
            .caminho
            .unwrap();
        dados.registrar_recente(SESSAO, "Teste", None).unwrap();
        fs::rename(antigo, &novo).unwrap();
        assert!(!dados.inicio().recentes[0].disponivel);
        assert!(dados.abrir_recente(OUTRA, &caminho).is_err());
        dados.abrir_projeto(OUTRA, &novo).unwrap();
        dados
            .registrar_recente(OUTRA, "Teste", Some(&caminho))
            .unwrap();
        let inicio = dados.inicio();
        assert_eq!(inicio.recentes.len(), 1);
        assert!(inicio.recentes[0].disponivel);
        dados
            .remover_recente(inicio.recentes[0].dados.caminho.as_deref())
            .unwrap();
        assert!(dados.inicio().recentes.is_empty());
        assert_eq!(fs::read_to_string(&novo).unwrap(), PROJETO);
    }

    #[test]
    fn restaura_snapshot_e_preserva_a_edicao_atual_antes_da_restauracao() {
        let pasta = tempfile::tempdir().unwrap();
        let caminho = pasta.path().join("teste.platina-studio");
        fs::write(&caminho, PROJETO).unwrap();
        let mut dados = Armazenamento::abrir(&pasta.path().join("privado")).unwrap();
        dados.abrir_projeto(SESSAO, &caminho).unwrap();
        let editado = PROJETO.replace("Base", "Versão editada");
        dados
            .gravar_projeto(SESSAO, "Teste", editado.clone(), None, true)
            .unwrap();
        let nao_salvo = editado.replace("Versão editada", "Versão ainda no editor");
        let snapshot = dados.historico(SESSAO).unwrap().remove(0);
        let restaurado = dados
            .restaurar(SESSAO, &snapshot.id, "Teste", &nao_salvo)
            .unwrap();
        assert_eq!(restaurado, PROJETO);
        assert_eq!(fs::read_to_string(&caminho).unwrap(), editado);
        let ultimo = dados.historico(SESSAO).unwrap().remove(0);
        assert_eq!(
            dados
                .restaurar(SESSAO, &ultimo.id, "Teste", &nao_salvo)
                .unwrap(),
            nao_salvo
        );
        dados
            .gravar_recuperacao(SESSAO, "Teste", &restaurado)
            .unwrap();
        dados
            .gravar_projeto(SESSAO, "Teste", restaurado, None, true)
            .unwrap();
        assert_eq!(fs::read_to_string(&caminho).unwrap(), PROJETO);
        assert!(!dados.recuperacao(SESSAO).unwrap().exists());
    }

    #[test]
    fn preserva_biblioteca_em_salvar_como_e_restauracao_de_snapshot() {
        let pasta = tempfile::tempdir().unwrap();
        let primeiro = pasta.path().join("primeiro.platina-studio");
        let segundo = pasta.path().join("segundo.platina-studio");
        let mut dados = Armazenamento::abrir(&pasta.path().join("privado")).unwrap();
        let com_midia = PROJETO.replace(
            r#""tipo":"guia""#,
            r#""tipo":"guia","biblioteca":[{"referencia":"studio:0123456789abcdef0123456789abcdef","nome":"capa.png","dados":"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII="}]"#,
        ).replace(r#""descricao":"Base""#, r#""descricao":"Base","capa":"studio:0123456789abcdef0123456789abcdef""#);
        dados
            .gravar_recuperacao(SESSAO, "Teste", &com_midia)
            .unwrap();
        assert_eq!(dados.recuperar(SESSAO).unwrap().arquivo.texto, com_midia);
        for destino in [&primeiro, &segundo] {
            dados
                .gravar_projeto(SESSAO, "Teste", com_midia.clone(), Some(destino), false)
                .unwrap();
            assert_eq!(fs::read_to_string(destino).unwrap(), com_midia);
        }
        dados
            .gravar_projeto(SESSAO, "Teste", PROJETO.to_owned(), None, false)
            .unwrap();
        let anterior = dados.historico(SESSAO).unwrap().remove(0);
        let restaurado = dados
            .restaurar(SESSAO, &anterior.id, "Teste", PROJETO)
            .unwrap();
        assert_eq!(restaurado, com_midia);
        assert_eq!(fs::read_to_string(primeiro).unwrap(), com_midia);
    }

    #[test]
    fn limita_historico_por_bytes_antes_de_atingir_a_contagem_maxima() {
        let pasta = tempfile::tempdir().unwrap();
        let raiz = pasta.path().join("privado");
        let dados = Armazenamento::abrir(&raiz).unwrap();
        let caminho = pasta.path().join("teste.platina-studio");
        let preenchimento = " ".repeat(86 * 1024 * 1024);
        for numero in 0..MAX_POR_PROJETO {
            let mut revisao = PROJETO.replace("Base", &format!("Versão {numero}"));
            revisao.push_str(&preenchimento);
            dados
                .salvar_snapshot(&caminho, "Teste", &revisao, true)
                .unwrap();
        }
        let registros = dados.registros_do_historico();
        assert_eq!(registros.len(), 5);
        let total = registros.iter().map(|item| item.2).sum::<u64>();
        assert!(total <= MAX_BYTES_HISTORICO);
        assert!(total + registros[0].2 > MAX_BYTES_HISTORICO);
        for (i, (_, arquivo, _)) in registros.iter().enumerate() {
            let conteudo = ler_conteudo(ler_registro(arquivo).unwrap().1).unwrap();
            assert!(conteudo.contains(&format!("Versão {}", 5 - i)));
        }
        println!("Histórico: {total} bytes, {} versões", registros.len());
    }

    #[test]
    fn limita_recentes_e_snapshots_e_nao_cria_historico_a_cada_autosave() {
        let pasta = tempfile::tempdir().unwrap();
        let mut dados = Armazenamento::abrir(&pasta.path().join("privado")).unwrap();
        for numero in 0..MAX_RECENTES + 2 {
            let caminho = pasta.path().join(format!("{numero}.platina-studio"));
            fs::write(&caminho, PROJETO).unwrap();
            dados.abrir_projeto(SESSAO, &caminho).unwrap();
            dados.registrar_recente(SESSAO, "Teste", None).unwrap();
        }
        assert_eq!(dados.inicio().recentes.len(), MAX_RECENTES);
        for numero in 0..4 {
            let alterado = PROJETO.replace("Base", &format!("Auto {numero}"));
            dados
                .gravar_projeto(SESSAO, "Teste", alterado, None, true)
                .unwrap();
        }
        assert_eq!(dados.historico(SESSAO).unwrap().len(), 1);
        for numero in 0..MAX_POR_PROJETO + 2 {
            let alterado = PROJETO.replace("Base", &format!("Manual {numero}"));
            dados
                .gravar_projeto(SESSAO, "Teste", alterado, None, false)
                .unwrap();
        }
        assert_eq!(dados.historico(SESSAO).unwrap().len(), MAX_POR_PROJETO);
    }
}

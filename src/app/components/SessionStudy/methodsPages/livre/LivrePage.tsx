"use client";

import { useCallback, useEffect, useState } from "react";
import { Timer, Check, X, Pause, Play, Sprout, Loader2, ArrowLeft } from "lucide-react";
import styles from "./livre.module.css";
import { toastErro } from "@/app/components/toasts/toastsPersonalizados";

type Status = "ativo" | "pausado" | "concluido" | string;
type Acao = "iniciar" | "pausar" | "concluir" | "cancelar";

interface LivreData {
  id: number;
  sessao_id: number;
  titulo?: string | null;
  status: Status;
  iniciado_em: string | null;
  tempo_gasto: number;
  tempo_decorrido: number;
}

interface LivrePageProps {
  livre_id: string;
  onVoltar: () => void;
}

const RAIO = 130;

function formatarTempo(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60).toString().padStart(2, "0");
  const s = (total % 60).toString().padStart(2, "0");
  return h > 0 ? `${h.toString().padStart(2, "0")}:${m}:${s}` : `${m}:${s}`;
}

export default function LivrePage({ livre_id: id, onVoltar }: LivrePageProps) {
  const BASE = `${process.env.NEXT_PUBLIC_API_URL}/api/livre/${id}`;

  const [livre, setLivre] = useState<LivreData | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [acaoEmCurso, setAcaoEmCurso] = useState<Acao | null>(null);

  const [base, setBase] = useState({ segundos: 0, em: Date.now() });
  const [agora, setAgora] = useState(Date.now());

  const buscarEstado = useCallback(async () => {
    try {
      const res = await fetch(BASE, { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        toastErro(body?.message ?? "Erro ao buscar estudo livre");
      }
      const data: LivreData = await res.json();
      setLivre(data);
      setBase({ segundos: data.tempo_decorrido ?? data.tempo_gasto ?? 0, em: Date.now() });
      setAgora(Date.now());
      setErro(null);
      return data;
    } catch (e) {
      toastErro(e instanceof Error ? e.message : "Erro ao buscar estudo livre");
      return null;
    }
  }, [BASE]);

  useEffect(() => {
    if (!id) return;
    setCarregando(true);
    buscarEstado().finally(() => setCarregando(false));
  }, [id, buscarEstado]);

  useEffect(() => {
    if (livre?.status !== "ativo") return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [livre?.status]);

  async function executar(acao: Acao, caminho: string, method: "POST" | "DELETE", msgErro: string) {
    setAcaoEmCurso(acao);
    try {
      const res = await fetch(`${BASE}${caminho}`, { method });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body?.message ?? msgErro);
      return true;
    } catch (e) {
      toastErro(e instanceof Error ? e.message : msgErro);
      return false;
    } finally {
      setAcaoEmCurso(null);
    }
  }

  async function iniciar() {
    if (await executar("iniciar", "/iniciar", "POST", "Erro ao iniciar")) await buscarEstado();
  }

  async function pausar() {
    if (await executar("pausar", "/pausar", "POST", "Erro ao pausar")) await buscarEstado();
  }

  async function concluir() {
    if (await executar("concluir", "/concluir", "POST", "Erro ao concluir")) await buscarEstado();
  }

  async function cancelar() {
    if (await executar("cancelar", "", "DELETE", "Erro ao cancelar")) onVoltar();
  }

  if (carregando) {
    return (
      <div className={styles.page}>
        <div className={styles.content}>
          <div className={`${styles.card} ${styles.main}`}>
            <Loader2 className={styles.spinner} />
            <p className={styles.subtitle}>Carregando estudo livre...</p>
          </div>
        </div>
      </div>
    );
  }

  if (erro && !livre) {
    return (
      <div className={styles.page}>
        <button className={styles.btnGhost} onClick={onVoltar} type="button">
          <ArrowLeft size={18} />
          Voltar
        </button>
        <div className={styles.content}>
          <div className={`${styles.card} ${styles.main}`}>
            <p className={styles.subtitle}>{erro}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!livre) return null;

  const ativo = livre.status === "ativo";
  const pausado = livre.status === "pausado";
  const concluido = livre.status === "concluido";
  const naoIniciado = !ativo && !pausado && !concluido;

  const segundos = ativo
    ? base.segundos + Math.floor((agora - base.em) / 1000)
    : base.segundos;

  const anguloRad = ((segundos % 60) / 60) * 2 * Math.PI - Math.PI / 2;
  const pontoX = 150 + RAIO * Math.cos(anguloRad);
  const pontoY = 150 + RAIO * Math.sin(anguloRad);

  const subtitulo = concluido
    ? "Sessão concluída. Bom trabalho!"
    : ativo
    ? "Estudando livremente. Sem pressa, sem meta."
    : pausado
    ? "Pausado. Retome quando estiver pronto."
    : "Pronto pra começar?";

  return (
    <div className={styles.page}>
      <button className={styles.btnGhost} onClick={onVoltar} type="button">
        <ArrowLeft size={18} />
        Voltar
      </button>

      <div className={styles.content}>
        <div className={`${styles.card} ${styles.main}`}>
          <div className={styles.header}>
            <div className={styles.headerTitleRow}>
              <Timer />
              <span className={styles.title}>{livre.titulo || "Estudo livre"}</span>
            </div>
            <p className={styles.subtitle}>{subtitulo}</p>

            {!naoIniciado && (
              <span
                className={`${styles.cicloBadge} ${pausado ? styles.cicloBadgePausa : ""}`}
              >
                {ativo ? "Em andamento" : pausado ? "Pausado" : "Concluído"}
              </span>
            )}
          </div>

          <div className={styles.timerWrapper}>
            <svg viewBox="0 0 300 300" className={styles.timerSvg}>
              <circle cx="150" cy="150" r={RAIO} className={styles.trackCircle} />
            </svg>
            {!concluido && (
              <svg
                viewBox="0 0 300 300"
                className={styles.timerSvg}
                style={{ transform: "none", position: "absolute", inset: 0 }}
              >
                <circle cx={pontoX} cy={pontoY} r={7} className={styles.progressDot} />
              </svg>
            )}

            <div className={styles.timerCenter}>
              <span className={styles.timerModo}>
                {naoIniciado ? "Aguardando" : concluido ? "Tempo total" : pausado ? "Pausado" : "Estudando"}
              </span>
              <span className={styles.timerValor}>{formatarTempo(segundos)}</span>
            </div>
          </div>

          {erro && <p className={styles.erroTexto}>{erro}</p>}

          {!concluido && (
            <div className={styles.controlsRow}>
              {ativo ? (
                <button
                  className={styles.controlBtn}
                  onClick={pausar}
                  disabled={acaoEmCurso !== null}
                >
                  {acaoEmCurso === "pausar" ? <Loader2 className={styles.spinnerSmall} /> : <Pause />}
                  Pausar
                </button>
              ) : (
                <button
                  className={`${styles.controlBtn} ${styles.controlBtnPrimario}`}
                  onClick={iniciar}
                  disabled={acaoEmCurso !== null}
                >
                  {acaoEmCurso === "iniciar" ? <Loader2 className={styles.spinnerSmall} /> : <Play />}
                  {pausado ? "Retomar" : "Iniciar"}
                </button>
              )}

              {!naoIniciado && (
                <button
                  className={`${styles.controlBtn} ${styles.controlBtnPrimario}`}
                  onClick={concluir}
                  disabled={acaoEmCurso !== null}
                >
                  {acaoEmCurso === "concluir" ? <Loader2 className={styles.spinnerSmall} /> : <Check />}
                  Concluir
                </button>
              )}

              <button className={styles.controlBtn} onClick={cancelar} disabled={acaoEmCurso !== null}>
                {acaoEmCurso === "cancelar" ? <Loader2 className={styles.spinnerSmall} /> : <X />}
                Cancelar
              </button>
            </div>
          )}

          <div className={styles.dica}>
            <Sprout />
            Distrações não constroem o futuro.
          </div>
        </div>
      </div>
    </div>
  );
}
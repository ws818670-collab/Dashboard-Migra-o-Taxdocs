import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

function App() {
  const [chamados, setChamados] = useState([]);
  const [allChamados, setAllChamados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "chamados_jira"),
      (snapshot) => {
        let data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        // 🔹 Log para debug no console do navegador
        console.log("📥 Dados recebidos do Firestore:", data);

        setAllChamados(data);

        // 🔹 Filtro de chamados ativos
        const ativos = data.filter((c) => {
          const statusValue = c.status_movidesk || c.status || "";
          const status = statusValue
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();

          return !(
            status.includes("fechado") ||
            status.includes("fechada") ||
            status.includes("concluido") ||
            status.includes("cancelado") ||
            status.includes("shipped")
          );
        });

        setChamados(ativos);
        setLoading(false);
      },
      (error) => {
        console.error("Erro ao buscar dados:", error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  // Contagens
  const totalGeral = allChamados.length;
  const totalAtivos = chamados.length;
  const totalMovidesk = chamados.filter((c) => c.id_chamado_movidesk).length;
  const totalELR = chamados.filter(c =>
    (c.key && c.key.trim() !== "") || (c.numero_elr && c.numero_elr.trim() !== "")
  ).length;
  const totalKT = chamados.filter(
    (c) => c.numero_kt && c.numero_kt.trim() !== "-" && c.numero_kt.trim() !== ""
  ).length;

  const formatDate = (dateStr) => {
    if (!dateStr || dateStr === "-") return "-";
    return dateStr.length >= 10 ? dateStr.substring(0, 10) : dateStr;
  };

  // Exportar para Excel
  const exportToExcel = () => {
    const dados = allChamados.map((c) => ({
      "Nº Movidesk": c.id_chamado_movidesk || "-",
      "Data Abertura Movidesk": c.data_abertura_movidesk || "-",
      "Data Fechamento Movidesk": formatDate(c.data_fechamento_movidesk),
      "Dias em Aberto Movidesk": c.dias_aberto_movidesk ?? "-",
      "Resumo": c.resumo || "-",
      "Nº ELR": c.key || c.numero_elr || "-",
      "Status": c.status_movidesk || c.status || "-",
      "Data Abertura ELR": c.data_abertura || "-",
      "Data Fechamento ELR": formatDate(c.data_fechamento),
      "Dias em Aberto ELR": c.dias_aberto ?? "-",
      "Nº KT": c.numero_kt || "-",
      "Cliente": c.cliente || c.customer_name || "-",
      "Data de Exportação": new Date().toISOString().slice(0, 10),
    }));

    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Chamados");

    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(blob, `chamados_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Atualizar painel via webhook n8n
  const atualizarPainel = async () => {
    setUpdating(true);
    try {
      const response = await fetch(
        "https://n8n.srv777899.hstgr.cloud/webhook/Atualizar Painel",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ trigger: "manual" }),
        }
      );
      if (!response.ok) throw new Error(`Erro HTTP: ${response.status}`);
      const data = await response.json();
      console.log("✅ Painel atualizado:", data);

      // Aguarda no mínimo 5 segundos antes de liberar o botão
      await new Promise((resolve) => setTimeout(resolve, 5000));

      alert("✅ Painel atualizado com sucesso! Os dados serão recarregados em breve.");
    } catch (err) {
      console.error("❌ Erro ao atualizar painel:", err);
      alert("❌ Erro ao atualizar painel. Verifique o webhook no n8n e o console para detalhes.");
    } finally {
      setUpdating(false);
    }
  };

  // Ordenar por data
  const sortedChamados = [...chamados].sort((a, b) => {
    const dateA = a.data_abertura || a.data_abertura_movidesk || "1970-01-01";
    const dateB = b.data_abertura || b.data_abertura_movidesk || "1970-01-01";
    return new Date(dateB) - new Date(dateA);
  });

  return (
    <div style={{ padding: "20px", fontFamily: "Arial" }}>
      <h1 style={{ marginBottom: "20px" }}>📊 Dashboard Consolidado</h1>

      {loading && <p style={{ color: "#007bff" }}>Carregando dados...</p>}

      {/* Botões */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <button
          onClick={exportToExcel}
          style={{
            padding: "10px 20px",
            background: "#4caf50",
            color: "white",
            border: "none",
            borderRadius: "5px",
            cursor: "pointer",
          }}
        >
          ⬇️ Exportar Excel
        </button>

        <button
          onClick={atualizarPainel}
          disabled={updating}
          style={{
            padding: "10px 20px",
            background: updating ? "#6c757d" : "#007bff",
            color: "white",
            border: "none",
            borderRadius: "5px",
            cursor: updating ? "not-allowed" : "pointer",
          }}
        >
          {updating ? "🔄 Atualizando..." : "🔄 Atualizar Painel"}
        </button>
      </div>

      {/* Cards */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", marginBottom: "30px" }}>
        <div style={{ flex: "1 1 200px", padding: "15px", background: "#d9edf7", borderRadius: "8px", textAlign: "center" }}>
          <h2 style={{ margin: 0, color: "#31708f" }}>{totalGeral}</h2>
          <p>Total geral de chamados</p>
        </div>
        <div style={{ flex: "1 1 200px", padding: "15px", background: "#e6f0ff", borderRadius: "8px", textAlign: "center" }}>
          <h2 style={{ margin: 0, color: "#003366" }}>{totalAtivos}</h2>
          <p>Total de chamados ativos</p>
        </div>
        <div style={{ flex: "1 1 200px", padding: "15px", background: "#d4edda", borderRadius: "8px", textAlign: "center" }}>
          <h2 style={{ margin: 0, color: "green" }}>{totalMovidesk}</h2>
          <p>Total de chamados Movidesk</p>
        </div>
        <div style={{ flex: "1 1 200px", padding: "15px", background: "#fff3cd", borderRadius: "8px", textAlign: "center" }}>
          <h2 style={{ margin: 0, color: "orange" }}>{totalELR}</h2>
          <p>Total de chamados ELR</p>
        </div>
        <div style={{ flex: "1 1 200px", padding: "15px", background: "#f8d7da", borderRadius: "8px", textAlign: "center" }}>
          <h2 style={{ margin: 0, color: "red" }}>{totalKT}</h2>
          <p>Total de chamados KT</p>
        </div>
      </div>

      {/* Tabela */}
      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead style={{ background: "#f0f0f0" }}>
          <tr>
            <th>Nº Movidesk</th>
            <th>Data Abertura Movidesk</th>
            <th>Data Fechamento Movidesk</th>
            <th>Dias em Aberto Movidesk</th>
            <th>Nº ELR</th>
            <th>Status</th>
            <th>Data Abertura ELR</th>
            <th>Data Fechamento ELR</th>
            <th>Dias em Aberto ELR</th>
            <th>Nº KT</th>
            <th>Cliente</th>
          </tr>
        </thead>
        <tbody>
          {sortedChamados.map((c, i) => (
            <tr key={i}>
              <td>{c.id_chamado_movidesk || "-"}</td>
              <td>{c.data_abertura_movidesk || "-"}</td>
              <td>{formatDate(c.data_fechamento_movidesk)}</td>
              <td style={{ textAlign: "center" }}>{c.dias_aberto_movidesk ?? "-"}</td>
              <td>{c.key || c.numero_elr || "-"}</td>
              <td>{c.status_movidesk || c.status || "-"}</td>
              <td>{c.data_abertura || "-"}</td>
              <td>{formatDate(c.data_fechamento)}</td>
              <td style={{ textAlign: "center" }}>{c.dias_aberto ?? "-"}</td>
              <td>{c.numero_kt || "-"}</td>
              <td>{c.cliente || c.customer_name || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}



export default App;

const functions = require("firebase-functions");
const fetch = require("node-fetch");
const cors = require("cors")({ origin: true });

// URL do webhook do n8n
const N8N_WEBHOOK_URL = "https://n8n.srv777899.hstgr.cloud/webhook/Atualizar Painel";

exports.atualizarPainel = functions.https.onRequest((req, res) => {
  cors(req, res, async () => {
    try {
      // Pode usar GET ou POST dependendo de como configurou no n8n
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: "POST",
      });

      // tenta ler como JSON, se não der, como texto
      let result;
      try {
        result = await response.json();
      } catch (e) {
        result = await response.text();
      }

      return res.status(200).json({
        success: true,
        message: "✅ Fluxo do n8n disparado com sucesso!",
        n8nResponse: result,
      });
    } catch (error) {
      console.error("❌ Erro ao chamar n8n:", error);
      return res.status(500).json({
        success: false,
        message: "Erro ao disparar fluxo no n8n",
        error: error.message,
      });
    }
  });
});

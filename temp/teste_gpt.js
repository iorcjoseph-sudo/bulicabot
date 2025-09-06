import axios from "axios";

const OPENAI_KEY = "SUA_KEY_AQUI";

async function testarAPI() {
  try {
    const resposta = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "Diga 'Olá Imperador'" }],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${OPENAI_KEY}`,
        },
      }
    );
    console.log("✅ Resposta:", resposta.data.choices[0].message.content);
  } catch (erro) {
    console.error("❌ Erro:", erro.response?.data || erro.message);
  }
}

testarAPI();

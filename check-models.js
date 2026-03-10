import dotenv from "dotenv";
dotenv.config();

async function listModels() {
    if (!process.env.GEMINI_API_KEY) {
        console.error("Error: GEMINI_API_KEY no está definida en el archivo .env");
        return;
    }

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
    );
    const data = await response.json();

    if (data.error) {
        console.error("Error de la API:", data.error.message);
        return;
    }

    if (!Array.isArray(data.models)) {
        console.log("No se encontraron modelos o la respuesta tiene un formato inesperado.");
        return;
    }

    console.log("Modelos disponibles para embeddings:");
    const embeddingModels = data.models.filter((model) =>
        (model.supportedGenerationMethods || []).some((method) =>
            method.toLowerCase().includes("embed")
        )
    );

    if (embeddingModels.length === 0) {
        console.log("(ninguno)");
        return;
    }

    embeddingModels.forEach((model) => {
        console.log(`- ${model.name} [${(model.supportedGenerationMethods || []).join(", ")}]`);
    });
}

listModels();
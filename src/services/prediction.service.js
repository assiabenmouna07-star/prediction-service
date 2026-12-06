const ort = require("onnxruntime-node");
const path = require("path");
const fs = require("fs");

const Prediction = require("../models/prediction.model");

const MODEL_VERSION = "v1.0";

// Rutas de los archivos del modelo
const modelPath = path.join(
    __dirname, "../../modelo/modelo.onnx"
);

const normPath = path.join(
    __dirname, "../../modelo/normalizacion.json"
);

// Cargar parámetros de normalización
const norm = JSON.parse(
    fs.readFileSync(normPath, "utf8")
);

let session;

// Inicializar el modelo
async function initModel() {
    session = await ort.InferenceSession.create(modelPath);
    console.log("Modelo ONNX cargado correctamente");
}

// Obtener nombres de las características
function getFeatures() {
    return norm.features;
}

// Indica si el modelo está cargado y listo
function isReady() {
    return session !== undefined;
}

// Realizar predicción
async function predict(features) {

    // Validar entrada
    if (
        !Array.isArray(features) ||
        features.length !== norm.mean.length ||
        !features.every(v =>
            typeof v === "number" && Number.isFinite(v)
        )
    ) {
        const error = new Error(
            `Se esperan ${norm.mean.length} valores numéricos`
        );
        error.status = 400;
        throw error;
    }

    // Normalizar las entradas
    const datos = features.map((valor, i) =>
        (valor - norm.mean[i]) / norm.scale[i]
    );

    // Construir tensor de entrada
    const tensor = new ort.Tensor(
        "float32",
        Float32Array.from(datos),
        [1, datos.length]
    );

    // Ejecutar inferencia
    const resultado = await session.run({
        [session.inputNames[0]]: tensor
    });

    // Devolver el consumo predicho
    return resultado[session.outputNames[0]].data[0];
}

// Predecir, guardar en MongoDB y devolver el resultado
async function createPrediction(features, meta) {

    if (!isReady()) {
        const error = new Error("Model is not ready");
        error.status = 503;
        throw error;
    }

    const info = meta || {};

    const start = Date.now();
    const value = await predict(features);   // valida, normaliza e infiere
    const latencyMs = Date.now() - start;

    const saved = await Prediction.create({
        dataId: info.dataId,
        source: info.source,
        correlationId: info.correlationId,
        features,
        prediction: value,
        modelVersion: MODEL_VERSION,
        latencyMs
    });

    return {
        predictionId: saved._id,
        prediction: value,
        timestamp: saved.createdAt,
        latencyMs
    };
}

module.exports = {
    initModel,
    getFeatures,
    predict,
    isReady,
    createPrediction
};
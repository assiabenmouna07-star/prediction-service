const predictionService = require("../services/prediction.service");
// Consultar características
function getFeatures(req, res) {
res.json({
features: predictionService.getFeatures()
});
}
async function predict(req, res) {
    try {
        const { features, meta } = req.body || {};

        const result = await predictionService.createPrediction(features, meta);

        res.status(201).json(result);

    } catch (error) {
        console.error(error);

        const known = error.status === 400 || error.status === 503;

        res.status(error.status || 500).json({
            error: known
                ? error.message
                : "Error al ejecutar la predicción"
        });
    }
}

const MODEL_VERSION = "v1.0";

function health(req, res) {
    res.status(200).json({
        status: "ok",
        service: "prediction-service"
    });
}

function ready(req, res) {
    if (predictionService.isReady()) {
        return res.status(200).json({
            ready: true,
            modelVersion: MODEL_VERSION
        });
    }

    res.status(503).json({
        ready: false,
        modelVersion: MODEL_VERSION,
        message: "Model is not ready"
    });
}
module.exports = {
getFeatures,
predict,
health,
ready
};
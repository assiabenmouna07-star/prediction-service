const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema({

    // Trazabilidad: de qué muestra viene y quién la pidió
    dataId:        { type: String },
    source:        { type: String },
    correlationId: { type: String },

    // Entrada y resultado
    features:     { type: [Number], required: true },
    prediction:   { type: Number, required: true },
    modelVersion: { type: String, required: true },
    latencyMs:    { type: Number, required: true }

}, {
    timestamps: true,
    collection: "predictions"
});

module.exports = mongoose.model("Prediction", predictionSchema);
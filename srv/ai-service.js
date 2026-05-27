const cds = require("@sap/cds");
const axios = require("axios");

module.exports = cds.service.impl(async function () {

  const db = await cds.connect.to("db");

  const {
    FSAnalysis
  } = db.entities("ai");

  /* =========================================================
     ANALYZE FUNCTIONAL SPECIFICATION
  ========================================================= */

  this.on("analyzeFS", async (req) => {

    try {

      const { documentPath } = req.data;

      /* =========================================
         VALIDATION
      ========================================= */

      if (!documentPath) {

        return req.error(
          400,
          "documentPath is required"
        );
      }

      /* =========================================
         CALL AI WORKFLOW SERVICE
      ========================================= */

      const response = await axios.post(
        "http://localhost:4000/analyze-fs",
        {
          documentPath,
        },
        {
          headers: {
            "Content-Type":
              "application/json",
          },
        }
      );

      const result = response.data;

      /* =========================================
         COLLECT CONFIDENCE
      ========================================= */

      const confidenceValues = [];

      const collectConfidence = (arr) => {

        if (!Array.isArray(arr)) return;

        arr.forEach((item) => {

          if (
            item &&
            typeof item.confidence === "number"
          ) {
            confidenceValues.push(
              item.confidence
            );
          }
        });
      };

      collectConfidence(
        result.observed_requirements
      );

      collectConfidence(
        result.inferred_requirements
      );

      collectConfidence(
        result.entities
      );

      collectConfidence(
        result.modules
      );

      collectConfidence(
        result.integrations
      );

      collectConfidence(
        result.validations
      );

      collectConfidence(
        result.risks
      );

      collectConfidence(
        result.missing_information
      );

      const overallConfidence =
        confidenceValues.length > 0
          ? Number(
              (
                confidenceValues.reduce(
                  (a, b) => a + b,
                  0
                ) / confidenceValues.length
              ).toFixed(2)
            )
          : 0;

      /* =========================================
         INSERT INTO DATABASE
      ========================================= */

      const insertedAnalysis =
        await db.run(
          INSERT.into(FSAnalysis).entries({

            fileName:
              documentPath,

            rawDocument: "",

            status:
              "COMPLETED",

            overallConfidence,

            observedRequirements:
              (
                result.observed_requirements || []
              ).map((r) => ({
                requirement:
                  r.requirement,

                confidence:
                  r.confidence,

                evidence:
                  r.evidence,
              })),

            inferredRequirements:
              (
                result.inferred_requirements || []
              ).map((r) => ({
                requirement:
                  r.requirement,

                confidence:
                  r.confidence,

                reason:
                  r.reason,
              })),

            entities:
              (
                result.entities || []
              ).map((e) => ({
                name:
                  e.name,

                type:
                  e.type,

                confidence:
                  e.confidence,

                evidence:
                  e.evidence,
              })),

            modules:
              (
                result.modules || []
              ).map((m) => ({
                name:
                  m.name,

                confidence:
                  m.confidence,

                evidence:
                  m.evidence,
              })),

            integrations:
              (
                result.integrations || []
              ).map((i) => ({
                system:
                  i.system,

                confidence:
                  i.confidence,

                evidence:
                  i.evidence,
              })),

            validations:
              (
                result.validations || []
              ).map((v) => ({
                validation:
                  v.validation,

                confidence:
                  v.confidence,

                evidence:
                  v.evidence,
              })),

            risks:
              (
                result.risks || []
              ).map((r) => ({
                risk:
                  r.risk,

                severity:
                  r.severity,

                confidence:
                  r.confidence,

                reason:
                  r.reason,
              })),

            missingInformation:
              (
                result.missing_information || []
              ).map((m) => ({
                item:
                  m.item,

                confidence:
                  m.confidence,

                reason:
                  m.reason,
              })),
          })
        );

      /* =========================================
         RETURN RESPONSE
      ========================================= */

      return {

        success: true,

        analysisId:
          insertedAnalysis.ID,

        overallConfidence,

        data: result,
      };

    } catch (err) {

      console.error(
        "AI Analysis Error:",
        err
      );

      return req.error(
        500,
        err.message ||
        "Internal Server Error"
      );
    }
  });

});
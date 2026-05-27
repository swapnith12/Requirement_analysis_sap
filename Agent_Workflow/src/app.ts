import { ChatOpenAI } from "@langchain/openai";
import { StateGraph, START, END } from "@langchain/langgraph";
import { Annotation } from "@langchain/langgraph";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import * as fs from "fs";
import {PDFParse} from 'pdf-parse';
import { env, loadEnvFile } from "process";
import "dotenv/config";
import { Client } from "@langchain/langgraph-sdk";
import express from "express";
import cors from "cors";
loadEnvFile(".env.example")

// const client = new Client();
// const streamResponse = client.runs.stream(
//   null, 
//   "agent", 
//   {
//     input: {
//       "messages": [
//         { "role": "user", "content": "What is LangGraph?"}
//       ]
//     },
//     streamMode: "messages-tuple",
//   }
// );
const app = express();

app.use(
  cors({
    origin: "*",
  })
);

app.use(express.json());

const llm = new ChatOpenAI({
  apiKey: env.OPEN_AI_API_KEY,
  model: "gpt-5.4-mini",
  temperature: 0.2,
});


const GraphState = Annotation.Root({
  documentPath: Annotation<string>(),
  rawDocument: Annotation<string>(),
  extractedRequirements: Annotation<any>(),
  observedRequirements: Annotation<any>(),
  inferredRequirements: Annotation<any>(),
  entities: Annotation<any>(),
  finalOutput: Annotation<any>(),
});



async function loadDocument(state: typeof GraphState.State) {
  const filePath = state.documentPath;

  if (!filePath) {
    throw new Error("documentPath missing");
  }

  let text = "";

  // PDF
  if (filePath.endsWith(".pdf")) {
    const buffer = fs.readFileSync(filePath);
    const parsed = new PDFParse(buffer);
    text = (await parsed.getText()).toString();
  }

  // TXT / FS documents
  else {
    text = fs.readFileSync(filePath, "utf-8");
  }

  return {
    ...state,
    rawDocument: text,
  };
}



async function requirementGatheringAgent(
  state: typeof GraphState.State
) {
const prompt = `
You are a senior SAP Functional Consultant and Enterprise Solution Architect.

Analyze the uploaded Functional Specification document carefully.

Your responsibilities:

1. Extract OBSERVED requirements explicitly mentioned in the document.
2. Infer IMPLIED requirements based on SAP enterprise implementation standards.
3. Extract business entities, SAP tables, APIs, modules, systems, and proper names.
4. Identify workflows, validations, dependencies, and integrations.
5. Detect implementation risks and missing information.
6. Assign confidence score for EVERY extracted item.
7. Provide evidence or reasoning for every confidence score.
8. Generate STRICT VALID JSON ONLY.
9. Do NOT return markdown.
10. Do NOT include explanations outside JSON.

CONFIDENCE SCORING RULES:

- 0.95 - 1.00
  Explicitly stated in the document.

- 0.75 - 0.94
  Strongly implied from business process context.

- 0.50 - 0.74
  Reasonable enterprise SAP inference.

- 0.30 - 0.49
  Weak assumption with limited evidence.

- Below 0.30
  Very uncertain or likely hallucinated.

IMPORTANT RULES:

- Every object MUST contain:
  - confidence
  - evidence OR reason

- observed_requirements:
  MUST contain direct supporting evidence from document.

- inferred_requirements:
  MUST explain WHY the requirement was inferred.

- entities:
  MUST classify whether it is:
    - SAP Table
    - API
    - Module
    - Business Object
    - External System
    - Workflow

- risks:
  MUST include severity:
    - LOW
    - MEDIUM
    - HIGH
    - CRITICAL

RETURN STRICT JSON FORMAT:

{
  "observed_requirements": [
    {
      "requirement": "",
      "confidence": 0.0,
      "evidence": ""
    }
  ],

  "inferred_requirements": [
    {
      "requirement": "",
      "confidence": 0.0,
      "reason": ""
    }
  ],

  "entities": [
    {
      "name": "",
      "type": "",
      "confidence": 0.0,
      "evidence": ""
    }
  ],

  "modules": [
    {
      "name": "",
      "confidence": 0.0,
      "evidence": ""
    }
  ],

  "integrations": [
    {
      "system": "",
      "confidence": 0.0,
      "evidence": ""
    }
  ],

  "validations": [
    {
      "validation": "",
      "confidence": 0.0,
      "evidence": ""
    }
  ],

  "risks": [
    {
      "risk": "",
      "severity": "",
      "confidence": 0.0,
      "reason": ""
    }
  ],

  "missing_information": [
    {
      "item": "",
      "confidence": 0.0,
      "reason": ""
    }
  ]
}

DOCUMENT:
${state.rawDocument}
`;
  const response = await llm.invoke([
    new SystemMessage(
      "You are an expert SAP AI Requirement Gathering Agent."
    ),
    new HumanMessage(prompt),
  ]);

  let parsed: any;

  try {
    parsed = JSON.parse(response.content as string);
  } catch (err) {
    parsed = {
      raw: response.content,
    };
  }

  return {
    ...state,
    extractedRequirements: parsed,
    observedRequirements: parsed.observed_requirements || [],
    inferredRequirements: parsed.inferred_requirements || [],
    entities: parsed.entities || [],
    finalOutput: parsed,
  };
}


const workflow = new StateGraph(GraphState)

  // NODE: LOAD DOCUMENT
  .addNode("loadDocument", loadDocument)

  // NODE: REQUIREMENT AGENT
  .addNode(
    "requirementGathering",
    requirementGatheringAgent
  )

  /* FLOW */
  .addEdge(START, "loadDocument")
  .addEdge("loadDocument", "requirementGathering")
  .addEdge("requirementGathering", END);



export const graph = workflow.compile();



async function run() {
  const result = await graph.invoke({
    documentPath: "./sample-fs.txt",
  });

  console.log(JSON.stringify(result.finalOutput, null, 2));
}

// run();


app.get("/health", (_, res) => {
  res.json({
    status: "AI Workflow Running",
  });
});



app.post(
  "/analyze-fs",
  async (req, res) => {
    try {

      const { documentPath } = req.body;

      if (!documentPath) {
        return res.status(400).json({
          error:
            "documentPath missing",
        });
      }

      const result =
        await graph.invoke({
          documentPath,
        });

      return res.json(
        result.finalOutput
      );

    } catch (err: any) {

      console.error(err);

      return res.status(500).json({
        error: err.message,
      });
    }
  }
);
app.listen(4000,()=>{
  console.log(`server listening at http://localhost:4000`)
  // run()
})
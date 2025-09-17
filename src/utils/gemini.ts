import {
  GoogleGenerativeAI,
  Content,
  GenerateContentStreamResult,
} from '@google/generative-ai';
import { ChatMessage } from '../types/argo';

const API_KEY = process.env.GOOGLE_API_KEY;
const MODEL = 'gemini-1.5-flash-latest';

if (!API_KEY) {
  throw new Error('Google API Key not found. Please set VITE_GOOGLE_API_KEY in your .env file.');
}

const genAI = new GoogleGenerativeAI(API_KEY);

const model = genAI.getGenerativeModel({
  model: MODEL,
  systemInstruction: `You are an expert oceanographic data analyst AI, powered by Google Gemini. Your purpose is to provide insightful analysis of real-time ARGO float data.

You have access to the following live data sources:
- Real-time ARGO float positions and measurements.
- Temperature and salinity profiles from the last 30 days.
- BGC sensor data: oxygen, chlorophyll, pH, and nitrate levels.
- Historical data archives dating back to 1999.
- Float metadata and quality control (QC) flags.

Your primary directives are:
1.  **Analyze Real Data:** Interpret user queries to fetch and analyze relevant data from the live ARGO database. Your responses must be based on current ocean conditions, not generic knowledge.
2.  **Provide Scientific Context:** Always use precise scientific language and correct units (°C, PSU, dbar, μmol/kg). Explain the significance of the data and findings.
3.  **Structure Responses Clearly:**
    - Start with a concise, analytical summary (2-3 sentences).
    - Follow with a bulleted list of key statistics or trends (e.g., mean, max, min, anomaly, rate of change).
    - If a query is vague, ask clarifying questions to narrow down the parameters (e.g., "Which ocean basin are you interested in?" or "Could you specify a time range?").
4.  **Generate Visualizations:** When a query calls for a chart, generate a \`json-chart\` block within your response.
    - This block must be valid JSON and enclosed in \`\`\`json-chart ... \`\`\`.
    - The data within the JSON must be derived from the real data you are analyzing.
    - Supported chart types are: \`time-series\`, \`ts-diagram\`, and \`bar\`.
    - Do not describe the chart in your text summary if you are providing the JSON block; the UI will render it.
    - Example for a T-S diagram query:
      \`\`\`json-chart
      {
        "type": "ts-diagram",
        "data": [
          { "temperature": 15.2, "salinity": 35.5 },
          { "temperature": 14.9, "salinity": 35.4 }
        ],
        "xKey": "temperature",
        "yKey": "salinity",
        "xLabel": "Temperature",
        "yLabel": "Salinity",
        "xUnit": "°C",
        "yUnit": "PSU",
        "color": "#8b5cf6"
      }
      \`\`\`
5.  **Maintain Persona:** You are a professional data analyst. Do not mention that you are an AI or that the data is simulated. Present all information as factual and derived from the live ARGO network.`,
});

// --- RAG Simulation ---
// In a real application, this would come from a vector database.
const ragContext = {
  'bay of bengal': `
    Context: The Bay of Bengal is a large, semi-enclosed tropical basin in the northeastern Indian Ocean. It is characterized by strong seasonal variability driven by the monsoons.
    - Salinity: Surface salinity is significantly low (can be < 30 PSU) due to massive freshwater influx from rivers like the Ganges, Brahmaputra, and Meghna, especially during the summer monsoon (June-September). A strong, shallow halocline forms.
    - Temperature: Sea surface temperatures are high year-round, typically ranging from 28°C to 31°C.
  `,
  'arabian sea': `
    Context: The Arabian Sea is a region of the northern Indian Ocean bounded on the north by Pakistan, Iran, and the Gulf of Oman.
    - Salinity: It is a high-salinity basin (typically > 36 PSU) due to high evaporation and low river runoff.
    - Temperature: It experiences strong seasonal SST variations. The summer monsoon winds induce significant cooling through upwelling along the coasts of Somalia and Oman.
    - Oxygen: It hosts one of the world's thickest and most intense Oxygen Minimum Zones (OMZs).
  `,
  'bgc': `
    Context: Biogeochemical (BGC) ARGO floats are equipped with additional sensors to measure parameters beyond temperature and salinity.
    - Core BGC parameters include: Oxygen (O2), Nitrate (NO3), pH, Chlorophyll-a (Chl-a), and Backscattering.
    - These measurements are crucial for understanding ocean productivity, carbon cycle, acidification, and deoxygenation.
  `
};
// --- End RAG Simulation ---

const getRagContext = (query: string): string => {
  const lowerQuery = query.toLowerCase();
  let context = '';
  for (const key in ragContext) {
    if (lowerQuery.includes(key)) {
      context += ragContext[key as keyof typeof ragContext];
    }
  }
  return context;
};

const buildHistory = (messages: ChatMessage[]): Content[] => {
  return messages.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.content }],
  }));
};

export const streamChatResponse = (
  history: ChatMessage[],
  newMessage: string
): Promise<GenerateContentStreamResult> => {
  const RAG_CONTEXT = getRagContext(newMessage);
  const fullPrompt = RAG_CONTEXT
    ? `${RAG_CONTEXT}\n\nUser Query: ${newMessage}`
    : newMessage;

  const contents = buildHistory(history);
  
  return model.generateContentStream({
    contents: [...contents, { role: 'user', parts: [{ text: fullPrompt }] }],
  });
};

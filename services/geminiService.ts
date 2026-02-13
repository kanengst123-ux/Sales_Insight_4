
import { GoogleGenAI, Type } from "@google/genai";
import { SalesAnalytics } from '../types';

export const getAIInsights = async (analytics: SalesAnalytics) => {
  // Creating a new instance right before use to ensure the most up-to-date API key is used
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    As a Senior Business Intelligence Analyst, analyze the following sales performance summary for the latest period:
    
    - Total Revenue: $${analytics.totalSales.toLocaleString()}
    - Total Net Profit: $${analytics.totalProfit.toLocaleString()}
    - Total Transactions: ${analytics.totalOrders}
    - Average Transaction Value: $${analytics.averageOrderValue.toFixed(2)}
    - Sales Performance by Product Category: ${JSON.stringify(analytics.salesByCategory)}
    - Regional Market Breakdown: ${JSON.stringify(analytics.salesByRegion)}
    
    Provide an executive strategic analysis including:
    1. A high-level summary of the performance.
    2. Specific factors (drivers) contributing to these numbers.
    3. Actionable strategic recommendations for growth.
    
    Output the response strictly in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A one-paragraph professional executive summary." },
            keyDrivers: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of the top 3 factors influencing the performance."
            },
            recommendations: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "3 strategic action items based on the data."
            },
          },
          required: ["summary", "keyDrivers", "recommendations"]
        },
      },
    });

    // Accessing .text as a property as per Gemini 3 guidelines
    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    
    return JSON.parse(text.trim());
  } catch (e) {
    console.error("Gemini AI Analysis Error:", e);
    return {
      summary: "We encountered an issue processing the AI insights. Please check your data source and API configuration.",
      keyDrivers: ["Unable to load drivers"],
      recommendations: ["Retry the analysis later"]
    };
  }
};

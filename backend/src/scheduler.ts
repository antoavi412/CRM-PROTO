// src/scheduler.ts

import dotenv from "dotenv";
dotenv.config();

import cron from "node-cron";
import { getAllCustomers, Customer } from "./services/dbService";
import { sendSMS, sendEmail } from "./services/messageService";
import { saveCSVReport, savePDFReport } from "./services/reportService";
import { prepareCustomerFeatures, performKMeansClustering } from "./services/mlService";
import { generateInsights } from "./ai/aiHelper";

// 🔍 Optional debug (remove after testing)
// console.log("Gemini Key:", process.env.GEMINI_API_KEY);

async function runAutomation() {
  console.log("🚀 Running AI automation...");

  try {
    // 1️⃣ Fetch customers
    const allCustomers: Customer[] = await getAllCustomers();

    if (!allCustomers || allCustomers.length === 0) {
      console.log("No customers found. Exiting automation.");
      return;
    }

    if (allCustomers.length < 2) {
      console.log("Not enough customers for clustering.");
      return;
    }

    // 2️⃣ Prepare ML features
    const features = prepareCustomerFeatures(allCustomers);

    const k = Math.min(3, features.length);
    const clusters = await performKMeansClustering(features, k);

    // 3️⃣ Identify gold cluster (highest total spend)
    const clusterTotals = clusters.map(c => c.centroid[0] || 0);
    const goldClusterIndex = clusterTotals.indexOf(Math.max(...clusterTotals));

    const goldCustomerIndexes = clusters[goldClusterIndex]?.points || [];
    const goldCustomers = goldCustomerIndexes.map(i => allCustomers[i]);

    console.log(`Identified ${goldCustomers.length} gold customers.`);

    // 4️⃣ AI Personalized Messaging (Gemini)
    for (const customer of goldCustomers) {
      try {
        const messagePrompt = `
Create a short premium personalized SMS offering an exclusive deal.
Include a compelling discount or special offer thanking them for their loyalty.
Keep it under 160 characters.

Customer Name: ${customer.name}
Total Spend: ${customer.total_value}
Purchase Count: ${customer.purchase_count}
        `;

        const aiMessage = await generateInsights(messagePrompt);

        await sendSMS(customer.phone, aiMessage);

        await sendEmail(
          customer.email,
          "Exclusive Gold Member Offer",
          aiMessage
        );

        console.log(`✅ Sent personalized message to ${customer.name}`);
      } catch (err) {
        console.error(`❌ Failed to message ${customer.name}:`, err);
      }
      // Add a 2s delay between customers to respect API rate limits
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    // 5️⃣ Generate AI Segmentation Report
    const reportPrompt = `
Generate a professional JSON summary report for customer segmentation.

Total Customers: ${allCustomers.length}
Clusters: ${JSON.stringify(clusters)}

You must return a raw JSON array of objects. Each object in the array should represent a specific insight or recommendation. It must have exactly these keys:
- "category": (e.g., "Cluster Description", "Gold Trend", "Revenue Insight", "Recommendation")
- "title": A short title for this insight.
- "details": A detailed description or finding.

Return strictly the JSON array. Do not include any other markdown or text.
    `;

    let reportJSON = "";

    try {
      reportJSON = await generateInsights(reportPrompt);

      // Clean up potential markdown formatting from the AI response
      if (reportJSON.includes('```')) {
        const match = reportJSON.match(/```(?:json)?\n([\s\S]*?)\n```/);
        if (match) {
          reportJSON = match[1];
        } else {
          reportJSON = reportJSON.replace(/```(?:json)?\n/g, '').replace(/```/g, '');
        }
      }
      reportJSON = reportJSON.trim();
    } catch (err) {
      console.error("❌ AI report generation failed:", err);
    }

    // 6️⃣ Save Reports
    if (reportJSON) {
      try {
        const data = JSON.parse(reportJSON);
        let htmlBody = `
        <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; margin: 40px; }
            h1 { color: #4F46E5; border-bottom: 2px solid #4F46E5; padding-bottom: 10px; }
            p.date { font-size: 14px; color: #6b7280; margin-bottom: 30px; }
            .card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
            .category { font-size: 12px; text-transform: uppercase; color: #6b7280; font-weight: bold; margin-bottom: 5px; }
            .title { font-size: 18px; font-weight: bold; color: #111827; margin-top: 0; margin-bottom: 10px; }
            .details { font-size: 14px; line-height: 1.6; color: #4b5563; }
            .footer { margin-top: 40px; font-size: 12px; color: #9ca3af; text-align: center; }
          </style>
        </head>
        <body>
          <h1>AI Segmentation & Insights Report</h1>
          <p class="date">Generated on ${new Date().toLocaleDateString()}</p>
        `;

        for (const item of data) {
          htmlBody += `
           <div class="card">
             <div class="category">${item.category || 'Insight'}</div>
             <h2 class="title">${item.title || ''}</h2>
             <div class="details">${item.details || ''}</div>
           </div>`;
        }

        htmlBody += `<div class="footer">Generated by Astro CRM AI</div></body></html>`;

        await saveCSVReport(reportJSON, "segmentation_report");
        await savePDFReport(htmlBody, "segmentation_report_pdf");

        console.log("📊 Reports saved successfully.");
      } catch (err) {
        console.error("❌ Failed to save reports:", err);
      }
    }

    console.log("✅ Automation complete!");
  } catch (err) {
    console.error("💥 Automation crashed:", err);
  }
}

// 🕘 Run daily at 9 AM
cron.schedule("0 9 * * *", runAutomation);

// 🔥 Run immediately for testing
runAutomation();
// ─── Mock Documentation Pages ─────────────────────────────────────────────────
// These simulate the output of a real scraper (e.g. scrapy / playwright).
// Each entry represents one documentation page with its raw markdown content.
// In production this would be replaced by actual scraping results.

export interface MockDocPage {
  url: string;
  title: string;
  content: string; // raw markdown / cleaned HTML-as-text
  scraped_at: string;
}

export const MOCK_DOCS: MockDocPage[] = [
  {
    url: "https://docs.acmesaas.com/getting-started/overview",
    title: "Getting Started – Overview",
    scraped_at: new Date().toISOString(),
    content: `# Getting Started with AcmeSaaS

AcmeSaaS is a revenue intelligence platform that gives B2B sales teams a 
real-time view of their entire pipeline. It connects to your CRM, email, 
and calendar to surface deal risk, recommend next actions, and forecast 
revenue with AI.

## Key Concepts

**Workspace** – A Workspace is the top-level unit of organisation. Each 
company gets one Workspace. All users, deals, and integrations live inside it.

**Pipeline** – A Pipeline is an ordered list of Stages. Deals move through 
Stages as they progress toward close. You can create multiple Pipelines 
(e.g. New Business, Expansion, Partnerships).

**Deal** – A Deal represents a single sales opportunity. Each deal has an 
owner, a stage, a close date, and an amount.

## First Steps

1. Connect your CRM (Salesforce, HubSpot, or Pipedrive) from the 
   Integrations page.
2. Invite your team from Settings → Team Members.
3. Open your Pipeline view and confirm that your existing deals have 
   imported correctly.
4. Set up your forecast categories in Settings → Forecast.

> **Tip:** The AI Risk Score is calculated nightly. You'll see it populate 
> on all deals within 24 hours of connecting your CRM.`,
  },
  {
    url: "https://docs.acmesaas.com/features/deal-risk",
    title: "Deal Risk & AI Insights",
    scraped_at: new Date().toISOString(),
    content: `# Deal Risk & AI Insights

AcmeSaaS analyses every deal in your pipeline and assigns it a **Risk Score** 
from 0 (no risk) to 100 (very high risk). The score is updated nightly.

## How Risk Is Calculated

The model weighs:

- **Activity gap** – days since last email or meeting
- **Stakeholder coverage** – number of distinct contacts engaged on the deal
- **Sentiment** – tone of recent email threads (positive / neutral / negative)
- **Close-date slippage** – how many times the close date has moved
- **Stage velocity** – time in the current stage vs. historical average

## Reading the Risk Dashboard

Navigate to **Pipeline → Risk Dashboard**. Each deal row shows:
- A colour-coded risk badge (green / amber / red)
- The top contributing factor
- A one-line AI recommendation ("Schedule a follow-up call", "Engage the 
  economic buyer", etc.)

Click any deal to open the **Deal Detail panel**, where you can see the 
full risk breakdown and the AI's recommended next action.

## Acting on Insights

- Click **Log Activity** to record a call or meeting directly from the 
  Deal Detail panel.
- Click **Send Nudge** to have AcmeSaaS draft a follow-up email and open 
  it in your default email client.

> **Note:** The Sentiment feature requires the Gmail or Outlook integration 
> to be enabled. Without it, sentiment is marked as "Unavailable" and the 
> risk score is calculated without that factor.

## Risk Score Conflict Note
Some users have reported that deals imported from Salesforce and HubSpot 
simultaneously (dual CRM sync) can show inconsistent risk scores until 
the nightly recalculation runs. This is a known edge case — if a prospect 
asks about it, acknowledge it and note that the fix is to use a single 
primary CRM.`,
  },
  {
    url: "https://docs.acmesaas.com/features/forecasting",
    title: "Revenue Forecasting",
    scraped_at: new Date().toISOString(),
    content: `# Revenue Forecasting

The Forecast module gives you a real-time view of your expected revenue 
for the current and next quarter.

## Forecast Categories

Each deal is assigned to exactly one forecast category:

| Category | Meaning |
|---|---|
| Commit | Rep is confident this will close |
| Best Case | Possible close with upside |
| Pipeline | Early-stage, directional only |
| Omit | Excluded from the forecast |

Reps set the category manually on each deal. Managers can override.

## AI Forecast

In addition to the rep-submitted forecast, AcmeSaaS generates an 
**AI Forecast** using the same risk model. The AI Forecast is shown as a 
range (e.g. $1.2M – $1.8M) rather than a single number, to reflect 
model uncertainty.

Navigate to **Forecast → AI Forecast** to see the current quarter 
side-by-side comparison of:
- Rep-submitted total
- Manager-adjusted total  
- AI Forecast range

## Submitting Your Forecast

1. Go to **Forecast → My Forecast**.
2. For each open deal, set the forecast category using the dropdown.
3. Click **Submit Forecast** at the top of the page.
4. Your manager will receive a notification and can review in 
   **Forecast → Team Forecast**.

## Export

Click **Export → CSV** to download the full forecast data for use in 
board presentations or financial models.`,
  },
  {
    url: "https://docs.acmesaas.com/integrations/crm",
    title: "CRM Integrations",
    scraped_at: new Date().toISOString(),
    content: `# CRM Integrations

AcmeSaaS supports native two-way sync with Salesforce, HubSpot, and Pipedrive.

## Connecting Your CRM

1. Go to **Settings → Integrations**.
2. Click the card for your CRM provider.
3. Click **Connect** and authenticate with your CRM admin credentials.
4. Select the objects to sync: Contacts, Accounts, Opportunities/Deals.
5. Click **Save & Sync**. The first full sync may take 10-30 minutes 
   depending on the size of your CRM.

## Sync Direction

- **CRM → AcmeSaaS**: All deal, contact, and account data flows in 
  automatically on a 15-minute polling cycle.
- **AcmeSaaS → CRM**: Activity logs and AI notes written back to CRM 
  are controlled via the **Write-back** toggle in Integration settings. 
  Disabled by default.

## Field Mapping

AcmeSaaS maps standard fields automatically. Custom fields can be mapped 
in **Settings → Integrations → Field Mapping**.

> **Important:** Enabling write-back will create new activity records in 
> your CRM. Ensure your CRM admin has reviewed the field mapping before 
> enabling write-back in a production environment.

## Supported CRM Versions

| CRM | Minimum Version |
|---|---|
| Salesforce | Enterprise Edition or higher |
| HubSpot | Sales Hub Starter or higher |
| Pipedrive | Advanced plan or higher |`,
  },
  {
    url: "https://docs.acmesaas.com/admin/team-settings",
    title: "Team & Admin Settings",
    scraped_at: new Date().toISOString(),
    content: `# Team & Admin Settings

## Roles

AcmeSaaS has three built-in roles:

| Role | Can Do |
|---|---|
| Admin | Full access, billing, integrations, user management |
| Manager | View all team deals, override forecast, run reports |
| Rep | View and edit own deals only |

## Inviting Users

1. Go to **Settings → Team Members**.
2. Click **Invite User**.
3. Enter the email address and select a role.
4. Click **Send Invite**. The user receives an email with a sign-up link 
   valid for 48 hours.

## Single Sign-On (SSO)

SSO via SAML 2.0 is available on the Enterprise plan. Configure it in 
**Settings → Security → SSO**.

## Audit Log

All admin actions (user invites, role changes, integration connects/disconnects) 
are logged in **Settings → Audit Log**. Logs are retained for 90 days.

## Data Retention

Deal and activity data is retained for the life of the subscription. 
On cancellation, data is available for export for 30 days, after which 
it is permanently deleted.`,
  },
];

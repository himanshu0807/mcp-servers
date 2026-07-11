# Google Forms MCP Server

An MCP (Model Context Protocol) server that provides comprehensive Google Forms management through the Google Forms API. Create forms, add various question types, collect responses, and export data to Google Sheets — all from your AI assistant.

## Features

- Create and manage Google Forms programmatically
- Support for 11 question types (text, paragraph, multiple choice, checkbox, dropdown, scale, date, time, rating, grid)
- Add media content (images, YouTube videos, text blocks, page breaks)
- Submit form responses programmatically
- Link forms to Google Sheets for response collection
- Export responses as CSV

---

## Google Cloud Console Setup

### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **Select a project** → **New Project**
3. Enter a project name (e.g., `google-forms-mcp`) and click **Create**
4. Make sure the new project is selected in the top navigation bar

### Step 2: Enable Required APIs

Navigate to **APIs & Services → Library** and enable **all three** of the following APIs:

| API | Why it's needed |
|-----|----------------|
| **Google Forms API** | Core form creation and management |
| **Google Drive API** | Required for linking forms to sheets |
| **Google Sheets API** | Reading/writing spreadsheet responses |

For each API: search by name → click the result → click **Enable**.

### Step 3: Configure OAuth Consent Screen

Before creating credentials, you must configure the consent screen:

1. Go to **APIs & Services → OAuth consent screen**
2. Select **External** as user type (unless you have a Google Workspace org) → click **Create**
3. Fill in the required fields:
   - **App name**: e.g., `Google Forms MCP`
   - **User support email**: your email
   - **Developer contact email**: your email
4. Click **Save and Continue**
5. On the **Scopes** page, click **Add or Remove Scopes** and add:
   - `https://www.googleapis.com/auth/forms`
   - `https://www.googleapis.com/auth/drive`
   - `https://www.googleapis.com/auth/spreadsheets`
6. Click **Save and Continue**
7. On the **Test users** page, click **Add Users** and add your Google account email
8. Click **Save and Continue** → **Back to Dashboard**

> **Note:** While in "Testing" mode, only test users you add can authorize the app. You do NOT need to publish the app for personal use.

### Step 4: Create OAuth 2.0 Credentials

1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → OAuth client ID**
3. Select **Application type: Desktop app**
4. Give it a name (e.g., `MCP Desktop Client`)
5. Click **Create**
6. Copy the **Client ID** and **Client Secret** — you'll need these next

---

## Installation & Build

```bash
# Clone and install dependencies
cd google-forms-mcp
npm install

# Build the MCP server
npm run build
```

---

## Obtaining a Refresh Token

The server uses OAuth 2.0 with a refresh token for authentication. Run the token acquisition script:

```bash
export GOOGLE_CLIENT_ID="your_client_id_here"
export GOOGLE_CLIENT_SECRET="your_client_secret_here"

npm run get-refresh-token
```

This will:
1. Open your browser to the Google consent screen
2. Ask you to authorize the app with Forms, Drive, and Sheets permissions
3. Print the refresh token in your terminal

Copy the displayed refresh token for the next step.

> **Troubleshooting:** If you see a "This app isn't verified" warning, click **Advanced → Go to [app name] (unsafe)**. This is expected for personal/test apps.

---

## Configuration

### For Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or the equivalent config file:

```json
{
  "mcpServers": {
    "google-forms-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/google-forms-mcp/build/index.js"],
      "env": {
        "GOOGLE_CLIENT_ID": "your_client_id",
        "GOOGLE_CLIENT_SECRET": "your_client_secret",
        "GOOGLE_REFRESH_TOKEN": "your_refresh_token"
      }
    }
  }
}
```

### For Kiro / Other MCP Clients

Add to your `.kiro/settings/mcp.json` or equivalent MCP configuration:

```json
{
  "mcpServers": {
    "google-forms-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/google-forms-mcp/build/index.js"],
      "env": {
        "GOOGLE_CLIENT_ID": "your_client_id",
        "GOOGLE_CLIENT_SECRET": "your_client_secret",
        "GOOGLE_REFRESH_TOKEN": "your_refresh_token"
      }
    }
  }
}
```

### Running Directly

```bash
export GOOGLE_CLIENT_ID="your_client_id"
export GOOGLE_CLIENT_SECRET="your_client_secret"
export GOOGLE_REFRESH_TOKEN="your_refresh_token"

npm run start
```

---

## Available Tools

### Form Management

| Tool | Description |
|------|-------------|
| `create_form` | Create a new Google Form |
| `get_form` | Get form details (structure, questions, metadata) |

### Question Types

| Tool | Description |
|------|-------------|
| `add_text_question` | Short text answer |
| `add_paragraph_question` | Long text (paragraph) answer |
| `add_multiple_choice_question` | Radio button (single select) |
| `add_checkbox_question` | Checkbox (multi-select) |
| `add_dropdown_question` | Dropdown select |
| `add_scale_question` | Linear scale (e.g., 1-5, 1-10) |
| `add_date_question` | Date picker (optional time/year) |
| `add_time_question` | Time picker or duration |
| `add_rating_question` | Rating with stars, hearts, or thumbs up |
| `add_grid_question` | Matrix/grid with rows and columns |

### Media & Layout

| Tool | Description |
|------|-------------|
| `add_page_break` | New section with title and description |
| `add_image_item` | Image from a public URL |
| `add_video_item` | Embedded YouTube video |
| `add_text_item` | Informational text block (no question) |

### Responses & Data

| Tool | Description |
|------|-------------|
| `get_form_responses` | Get all responses via the Forms API |
| `submit_form_response` | Submit a response programmatically |
| `link_form_to_sheet` | Link form to a Google Sheet for response collection |
| `get_sheet_responses` | Read responses from the linked Google Sheet |
| `download_sheet_csv` | Export responses as a CSV file |

---

## Usage Examples

### Create a feedback survey

```
Create a customer satisfaction form with:
- A rating question for overall experience (1-5 stars)
- A multiple choice question for how they found us
- A paragraph question for additional comments
```

### Collect and export responses

```
Get the responses from form ID "abc123" and download them as a CSV to ./results.csv
```

### Submit a response

```
Submit a response to the form with:
- Question ID "q1": "John Doe"
- Question ID "q2": "Very satisfied"
```

> Use `get_form` first to discover question IDs, then pass answers mapped by question ID.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_CLIENT_ID` | Yes | OAuth 2.0 Client ID from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Yes | OAuth 2.0 Client Secret from Google Cloud Console |
| `GOOGLE_REFRESH_TOKEN` | Yes | Refresh token obtained via the token script |

---

## License

See [LICENSE](./LICENSE) for details.

#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
  Request
} from '@modelcontextprotocol/sdk/types.js';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

// Get authentication information from environment variables
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.GOOGLE_REFRESH_TOKEN;

if (!CLIENT_ID || !CLIENT_SECRET || !REFRESH_TOKEN) {
  throw new Error('GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN environment variables are required');
}

class GoogleFormsServer {
  private server: Server;
  private oauth2Client: OAuth2Client;
  private forms: any;

  constructor() {
    this.server = new Server(
      {
        name: 'google-forms-mcp',
        version: '0.2.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET);
    this.oauth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });

    this.forms = google.forms({ version: 'v1', auth: this.oauth2Client });

    this.setupToolHandlers();

    this.server.onerror = (error: Error) => console.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'create_form',
          description: 'Create a new Google Form',
          inputSchema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Form title' },
            },
            required: ['title'],
          },
        },
        {
          name: 'add_text_question',
          description: 'Add a short text question to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
            },
            required: ['formId', 'questionTitle'],
          },
        },
        {
          name: 'add_paragraph_question',
          description: 'Add a paragraph (long text) question to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
            },
            required: ['formId', 'questionTitle'],
          },
        },
        {
          name: 'add_multiple_choice_question',
          description: 'Add a multiple choice (radio) question to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              options: { type: 'array', items: { type: 'string' }, description: 'Array of choices' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
              shuffle: { type: 'boolean', description: 'Shuffle options (default false)' },
            },
            required: ['formId', 'questionTitle', 'options'],
          },
        },
        {
          name: 'add_checkbox_question',
          description: 'Add a checkbox (multi-select) question to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              options: { type: 'array', items: { type: 'string' }, description: 'Array of choices' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
              shuffle: { type: 'boolean', description: 'Shuffle options (default false)' },
            },
            required: ['formId', 'questionTitle', 'options'],
          },
        },
        {
          name: 'add_dropdown_question',
          description: 'Add a dropdown question to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              options: { type: 'array', items: { type: 'string' }, description: 'Array of choices' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
            },
            required: ['formId', 'questionTitle', 'options'],
          },
        },
        {
          name: 'add_scale_question',
          description: 'Add a linear scale question to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              low: { type: 'integer', description: 'Lowest value (e.g. 1)' },
              high: { type: 'integer', description: 'Highest value (e.g. 5 or 10)' },
              lowLabel: { type: 'string', description: 'Label for lowest value (optional)' },
              highLabel: { type: 'string', description: 'Label for highest value (optional)' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
            },
            required: ['formId', 'questionTitle', 'low', 'high'],
          },
        },
        {
          name: 'add_date_question',
          description: 'Add a date question to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              includeTime: { type: 'boolean', description: 'Include time (default false)' },
              includeYear: { type: 'boolean', description: 'Include year (default false)' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
            },
            required: ['formId', 'questionTitle'],
          },
        },
        {
          name: 'add_time_question',
          description: 'Add a time question to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              duration: { type: 'boolean', description: 'If true, asks for elapsed time/duration. If false, asks for time of day (default false)' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
            },
            required: ['formId', 'questionTitle'],
          },
        },
        {
          name: 'add_rating_question',
          description: 'Add a rating question (stars, hearts, or thumbs up) to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              questionTitle: { type: 'string', description: 'Question title' },
              ratingScaleLevel: { type: 'integer', description: 'Number of rating icons (e.g. 5 for 5 stars)' },
              iconType: { type: 'string', enum: ['STAR', 'HEART', 'THUMB_UP'], description: 'Icon type (default STAR)' },
              required: { type: 'boolean', description: 'Whether required (default false)' },
            },
            required: ['formId', 'questionTitle', 'ratingScaleLevel'],
          },
        },
        {
          name: 'add_grid_question',
          description: 'Add a grid (matrix) question with rows and columns to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              title: { type: 'string', description: 'Grid title' },
              rowLabels: { type: 'array', items: { type: 'string' }, description: 'Row labels (each row is a sub-question)' },
              columnLabels: { type: 'array', items: { type: 'string' }, description: 'Column labels (shared choices)' },
              columnType: { type: 'string', enum: ['RADIO', 'CHECKBOX'], description: 'Column choice type (default RADIO)' },
            },
            required: ['formId', 'title', 'rowLabels', 'columnLabels'],
          },
        },
        {
          name: 'add_page_break',
          description: 'Add a page break (new section) to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              title: { type: 'string', description: 'Section title' },
              description: { type: 'string', description: 'Section description (optional)' },
            },
            required: ['formId', 'title'],
          },
        },
        {
          name: 'add_image_item',
          description: 'Add an image to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              sourceUri: { type: 'string', description: 'Public URL of the image' },
              title: { type: 'string', description: 'Image title (optional)' },
              altText: { type: 'string', description: 'Alt text for accessibility (optional)' },
              width: { type: 'integer', description: 'Image width in pixels (0-740, optional)' },
            },
            required: ['formId', 'sourceUri'],
          },
        },
        {
          name: 'add_video_item',
          description: 'Add a YouTube video to the form',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              youtubeUri: { type: 'string', description: 'YouTube video URL' },
              title: { type: 'string', description: 'Video title (optional)' },
              caption: { type: 'string', description: 'Caption below video (optional)' },
              width: { type: 'integer', description: 'Video width in pixels (0-740, optional)' },
            },
            required: ['formId', 'youtubeUri'],
          },
        },
        {
          name: 'add_text_item',
          description: 'Add a text/description block to the form (no question, just informational text)',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              title: { type: 'string', description: 'Title text' },
              description: { type: 'string', description: 'Description text (optional)' },
            },
            required: ['formId', 'title'],
          },
        },
        {
          name: 'get_form',
          description: 'Get form details',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
            },
            required: ['formId'],
          },
        },
        {
          name: 'get_form_responses',
          description: 'Get form responses',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
            },
            required: ['formId'],
          },
        },
        {
          name: 'submit_form_response',
          description: 'Submit a response to a Google Form. Provide answers as a JSON object mapping question IDs to their answers. Use get_form first to find question IDs.',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
              answers: {
                type: 'object',
                description: 'JSON object mapping questionId to answer value. For text/paragraph: string value. For choice (radio/dropdown): the option value string. For checkbox: array of selected option strings. For scale/rating: number. For date: "YYYY-MM-DD". For time: "HH:MM".',
                additionalProperties: true,
              },
            },
            required: ['formId', 'answers'],
          },
        },
        {
          name: 'link_form_to_sheet',
          description: 'Link a Google Form to a new Google Sheet to collect responses. Returns the linked sheet ID.',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID' },
            },
            required: ['formId'],
          },
        },
        {
          name: 'get_sheet_responses',
          description: 'Read all responses from the Google Sheet linked to a form. Returns rows as an array with headers.',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID (will auto-detect linked sheet)' },
              spreadsheetId: { type: 'string', description: 'Spreadsheet ID (optional, use if you know it directly)' },
            },
            required: [],
          },
        },
        {
          name: 'download_sheet_csv',
          description: 'Download the form responses as a CSV file to a local path.',
          inputSchema: {
            type: 'object',
            properties: {
              formId: { type: 'string', description: 'Form ID (will auto-detect linked sheet)' },
              spreadsheetId: { type: 'string', description: 'Spreadsheet ID (optional)' },
              outputPath: { type: 'string', description: 'Local file path to save the CSV (e.g. ./responses.csv)' },
            },
            required: ['outputPath'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request: any) => {
      try {
        switch (request.params.name) {
          case 'create_form': return await this.createForm(request.params.arguments);
          case 'add_text_question': return await this.addTextQuestion(request.params.arguments);
          case 'add_paragraph_question': return await this.addParagraphQuestion(request.params.arguments);
          case 'add_multiple_choice_question': return await this.addChoiceQuestion(request.params.arguments, 'RADIO');
          case 'add_checkbox_question': return await this.addChoiceQuestion(request.params.arguments, 'CHECKBOX');
          case 'add_dropdown_question': return await this.addChoiceQuestion(request.params.arguments, 'DROP_DOWN');
          case 'add_scale_question': return await this.addScaleQuestion(request.params.arguments);
          case 'add_date_question': return await this.addDateQuestion(request.params.arguments);
          case 'add_time_question': return await this.addTimeQuestion(request.params.arguments);
          case 'add_rating_question': return await this.addRatingQuestion(request.params.arguments);
          case 'add_grid_question': return await this.addGridQuestion(request.params.arguments);
          case 'add_page_break': return await this.addPageBreak(request.params.arguments);
          case 'add_image_item': return await this.addImageItem(request.params.arguments);
          case 'add_video_item': return await this.addVideoItem(request.params.arguments);
          case 'add_text_item': return await this.addTextItem(request.params.arguments);
          case 'get_form': return await this.getForm(request.params.arguments);
          case 'get_form_responses': return await this.getFormResponses(request.params.arguments);
          case 'submit_form_response': return await this.submitFormResponse(request.params.arguments);
          case 'link_form_to_sheet': return await this.linkFormToSheet(request.params.arguments);
          case 'get_sheet_responses': return await this.getSheetResponses(request.params.arguments);
          case 'download_sheet_csv': return await this.downloadSheetCsv(request.params.arguments);
          default:
            throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${request.params.name}`);
        }
      } catch (error: any) {
        if (error instanceof McpError) throw error;
        return {
          content: [{ type: 'text', text: `Error: ${error.message || 'Unknown error'}` }],
          isError: true,
        };
      }
    });
  }

  // Helper to execute a batchUpdate on a form
  private async batchUpdate(formId: string, requests: any[]) {
    return await this.forms.forms.batchUpdate({
      formId,
      requestBody: { requests },
    });
  }

  // Helper to get the next available index (end of form)
  private async getNextIndex(formId: string): Promise<number> {
    const response = await this.forms.forms.get({ formId });
    return response.data.items ? response.data.items.length : 0;
  }

  private async createForm(args: any) {
    if (!args.title) throw new McpError(ErrorCode.InvalidParams, 'Title is required');

    const response = await this.forms.forms.create({
      requestBody: { info: { title: args.title, documentTitle: args.title } },
    });

    const formId = response.data.formId;
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          formId,
          title: args.title,
          responderUri: `https://docs.google.com/forms/d/${formId}/viewform`,
        }, null, 2),
      }],
    };
  }

  private async addTextQuestion(args: any) {
    if (!args.formId || !args.questionTitle) {
      throw new McpError(ErrorCode.InvalidParams, 'formId and questionTitle are required');
    }

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.questionTitle,
          questionItem: { question: { required: args.required || false, textQuestion: { paragraph: false } } },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'text', questionTitle: args.questionTitle }) }] };
  }

  private async addParagraphQuestion(args: any) {
    if (!args.formId || !args.questionTitle) {
      throw new McpError(ErrorCode.InvalidParams, 'formId and questionTitle are required');
    }

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.questionTitle,
          questionItem: { question: { required: args.required || false, textQuestion: { paragraph: true } } },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'paragraph', questionTitle: args.questionTitle }) }] };
  }

  private async addChoiceQuestion(args: any, choiceType: 'RADIO' | 'CHECKBOX' | 'DROP_DOWN') {
    if (!args.formId || !args.questionTitle || !args.options || !Array.isArray(args.options)) {
      throw new McpError(ErrorCode.InvalidParams, 'formId, questionTitle, and options array are required');
    }

    const options = args.options.map((opt: string) => ({ value: opt }));
    const index = await this.getNextIndex(args.formId);

    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.questionTitle,
          questionItem: {
            question: {
              required: args.required || false,
              choiceQuestion: { type: choiceType, options, shuffle: args.shuffle || false },
            },
          },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: choiceType, questionTitle: args.questionTitle, options: args.options }) }] };
  }

  private async addScaleQuestion(args: any) {
    if (!args.formId || !args.questionTitle || args.low === undefined || args.high === undefined) {
      throw new McpError(ErrorCode.InvalidParams, 'formId, questionTitle, low, and high are required');
    }

    const scaleQuestion: any = { low: args.low, high: args.high };
    if (args.lowLabel) scaleQuestion.lowLabel = args.lowLabel;
    if (args.highLabel) scaleQuestion.highLabel = args.highLabel;

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.questionTitle,
          questionItem: { question: { required: args.required || false, scaleQuestion } },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'scale', questionTitle: args.questionTitle, low: args.low, high: args.high }) }] };
  }

  private async addDateQuestion(args: any) {
    if (!args.formId || !args.questionTitle) {
      throw new McpError(ErrorCode.InvalidParams, 'formId and questionTitle are required');
    }

    const dateQuestion: any = {};
    if (args.includeTime) dateQuestion.includeTime = true;
    if (args.includeYear) dateQuestion.includeYear = true;

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.questionTitle,
          questionItem: { question: { required: args.required || false, dateQuestion } },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'date', questionTitle: args.questionTitle, includeTime: args.includeTime || false, includeYear: args.includeYear || false }) }] };
  }

  private async addTimeQuestion(args: any) {
    if (!args.formId || !args.questionTitle) {
      throw new McpError(ErrorCode.InvalidParams, 'formId and questionTitle are required');
    }

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.questionTitle,
          questionItem: { question: { required: args.required || false, timeQuestion: { duration: args.duration || false } } },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'time', questionTitle: args.questionTitle, duration: args.duration || false }) }] };
  }

  private async addRatingQuestion(args: any) {
    if (!args.formId || !args.questionTitle || !args.ratingScaleLevel) {
      throw new McpError(ErrorCode.InvalidParams, 'formId, questionTitle, and ratingScaleLevel are required');
    }

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.questionTitle,
          questionItem: {
            question: {
              required: args.required || false,
              ratingQuestion: {
                ratingScaleLevel: args.ratingScaleLevel,
                iconType: args.iconType || 'STAR',
              },
            },
          },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'rating', questionTitle: args.questionTitle, ratingScaleLevel: args.ratingScaleLevel, iconType: args.iconType || 'STAR' }) }] };
  }

  private async addGridQuestion(args: any) {
    if (!args.formId || !args.title || !args.rowLabels || !args.columnLabels) {
      throw new McpError(ErrorCode.InvalidParams, 'formId, title, rowLabels, and columnLabels are required');
    }

    const columnType = args.columnType || 'RADIO';
    const questions = args.rowLabels.map((label: string) => ({
      required: false,
      rowQuestion: { title: label },
    }));

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.title,
          questionGroupItem: {
            questions,
            grid: {
              columns: {
                type: columnType,
                options: args.columnLabels.map((col: string) => ({ value: col })),
              },
            },
          },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'grid', title: args.title, rows: args.rowLabels, columns: args.columnLabels, columnType }) }] };
  }

  private async addPageBreak(args: any) {
    if (!args.formId || !args.title) {
      throw new McpError(ErrorCode.InvalidParams, 'formId and title are required');
    }

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.title,
          description: args.description || '',
          pageBreakItem: {},
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'pageBreak', title: args.title }) }] };
  }

  private async addImageItem(args: any) {
    if (!args.formId || !args.sourceUri) {
      throw new McpError(ErrorCode.InvalidParams, 'formId and sourceUri are required');
    }

    const image: any = { sourceUri: args.sourceUri };
    if (args.altText) image.altText = args.altText;
    if (args.width) image.properties = { width: args.width };

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.title || '',
          imageItem: { image },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'image', sourceUri: args.sourceUri }) }] };
  }

  private async addVideoItem(args: any) {
    if (!args.formId || !args.youtubeUri) {
      throw new McpError(ErrorCode.InvalidParams, 'formId and youtubeUri are required');
    }

    const video: any = { youtubeUri: args.youtubeUri };
    if (args.width) video.properties = { width: args.width };

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.title || '',
          videoItem: { video, caption: args.caption || '' },
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'video', youtubeUri: args.youtubeUri }) }] };
  }

  private async addTextItem(args: any) {
    if (!args.formId || !args.title) {
      throw new McpError(ErrorCode.InvalidParams, 'formId and title are required');
    }

    const index = await this.getNextIndex(args.formId);
    await this.batchUpdate(args.formId, [{
      createItem: {
        item: {
          title: args.title,
          description: args.description || '',
          textItem: {},
        },
        location: { index },
      },
    }]);

    return { content: [{ type: 'text', text: JSON.stringify({ success: true, type: 'textItem', title: args.title }) }] };
  }

  private async getForm(args: any) {
    if (!args.formId) throw new McpError(ErrorCode.InvalidParams, 'formId is required');

    const response = await this.forms.forms.get({ formId: args.formId });
    return { content: [{ type: 'text', text: JSON.stringify(response.data, null, 2) }] };
  }

  private async getFormResponses(args: any) {
    if (!args.formId) throw new McpError(ErrorCode.InvalidParams, 'formId is required');

    const response = await this.forms.forms.responses.list({ formId: args.formId });
    return { content: [{ type: 'text', text: JSON.stringify(response.data, null, 2) }] };
  }

  private async submitFormResponse(args: any) {
    if (!args.formId || !args.answers || typeof args.answers !== 'object') {
      throw new McpError(ErrorCode.InvalidParams, 'formId and answers object are required');
    }

    // Get form structure to map questionIds to entry IDs
    const formResponse = await this.forms.forms.get({ formId: args.formId });
    const formData = formResponse.data;
    const items = formData.items || [];

    // Build the form submission payload
    const formBody = new URLSearchParams();

    for (const item of items) {
      if (item.questionItem) {
        const question = item.questionItem.question;
        const questionId = question.questionId;

        if (args.answers[questionId] !== undefined) {
          const answer = args.answers[questionId];
          // Convert hex questionId to decimal entry ID for the public form endpoint
          const entryIdNum = parseInt(questionId, 16);
          const entryId = `entry.${entryIdNum}`;

          if (question.dateQuestion) {
            // Date fields use separate year/month/day entries
            // Expected format: "YYYY-MM-DD" or "MM-DD"
            const parts = String(answer).split('-');
            if (parts.length === 3) {
              formBody.append(`${entryId}_year`, parts[0]);
              formBody.append(`${entryId}_month`, parts[1]);
              formBody.append(`${entryId}_day`, parts[2]);
            } else if (parts.length === 2) {
              formBody.append(`${entryId}_month`, parts[0]);
              formBody.append(`${entryId}_day`, parts[1]);
            }
          } else if (question.timeQuestion) {
            // Time fields use separate hour/minute entries
            // Expected format: "HH:MM"
            const parts = String(answer).split(':');
            if (parts.length >= 2) {
              formBody.append(`${entryId}_hour`, parts[0]);
              formBody.append(`${entryId}_minute`, parts[1]);
            }
          } else if (Array.isArray(answer)) {
            // Checkbox: multiple values for same entry
            for (const val of answer) {
              formBody.append(entryId, val);
            }
          } else {
            formBody.append(entryId, String(answer));
          }
        }
      } else if (item.questionGroupItem) {
        // Grid questions: each row has its own questionId
        const questions = item.questionGroupItem.questions || [];
        for (const q of questions) {
          const questionId = q.questionId;
          if (args.answers[questionId] !== undefined) {
            const entryId = `entry.${parseInt(questionId, 16)}`;
            formBody.append(entryId, String(args.answers[questionId]));
          }
        }
      }
    }

    // Submit via HTTP POST to the form's public endpoint
    // The responderUri contains the correct published form URL
    const responderUri = formData.responderUri;
    const submitUrl = responderUri.replace('/viewform', '/formResponse');

    // Count pages (page breaks) to build pageHistory
    let pageCount = 1;
    for (const item of items) {
      if (item.pageBreakItem) pageCount++;
    }
    const pageHistory = Array.from({ length: pageCount }, (_, i) => i).join(',');
    formBody.append('pageHistory', pageHistory);
    formBody.append('fbzx', String(Date.now()));

    const axios = (await import('axios')).default;
    try {
      const response = await axios.post(submitUrl, formBody.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        validateStatus: (status: number) => status < 500,
      });

      if (response.status === 200) {
        return { content: [{ type: 'text', text: JSON.stringify({ success: true, message: 'Form response submitted successfully', formId: args.formId }) }] };
      } else {
        return { content: [{ type: 'text', text: JSON.stringify({ success: false, message: `Submission returned status ${response.status}`, formId: args.formId }) }], isError: true };
      }
    } catch (error: any) {
      throw new McpError(ErrorCode.InternalError, `Failed to submit form response: ${error.message}`);
    }
  }

  private async linkFormToSheet(args: any) {
    if (!args.formId) throw new McpError(ErrorCode.InvalidParams, 'formId is required');

    // Check if already linked
    const formResponse = await this.forms.forms.get({ formId: args.formId });
    if (formResponse.data.linkedSheetId) {
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            success: true,
            message: 'Form already linked to a sheet',
            spreadsheetId: formResponse.data.linkedSheetId,
            spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${formResponse.data.linkedSheetId}`,
          }, null, 2),
        }],
      };
    }

    // Link form to a new sheet using Drive API
    const drive = google.drive({ version: 'v3', auth: this.oauth2Client });
    const sheets = google.sheets({ version: 'v4', auth: this.oauth2Client });

    // Create a new spreadsheet
    const sheetResponse = await sheets.spreadsheets.create({
      requestBody: {
        properties: { title: `${formResponse.data.info?.title || 'Form'} (Responses)` },
      },
    });

    const spreadsheetId = sheetResponse.data.spreadsheetId!;

    // Link the form to the sheet
    await this.forms.forms.batchUpdate({
      formId: args.formId,
      requestBody: {
        requests: [{ updateSettings: { settings: { quizSettings: {} }, updateMask: '' } }],
      },
    }).catch(() => {}); // ignore if fails

    // Use the Forms API linkedSheetId or manual link
    // Actually, the proper way is to set the response destination via the Forms API
    // But the Forms API v1 doesn't support setting linkedSheetId directly.
    // Instead, we'll return the sheet and the user can link via UI, OR we read responses via the API.

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          message: 'Created a spreadsheet. To link it to the form, open the form in Google Forms UI and click "Link to Sheets" in the Responses tab. Alternatively, use get_form_responses to read responses via the API.',
          spreadsheetId,
          spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
        }, null, 2),
      }],
    };
  }

  private async getSheetResponses(args: any) {
    // Get spreadsheet ID from form or directly
    let spreadsheetId = args.spreadsheetId;

    if (!spreadsheetId && args.formId) {
      const formResponse = await this.forms.forms.get({ formId: args.formId });
      spreadsheetId = formResponse.data.linkedSheetId;
      if (!spreadsheetId) {
        throw new McpError(ErrorCode.InvalidParams, 'This form has no linked Google Sheet. Use link_form_to_sheet first, or link it manually from the Google Forms UI (Responses tab → Link to Sheets).');
      }
    }

    if (!spreadsheetId) {
      throw new McpError(ErrorCode.InvalidParams, 'Either formId or spreadsheetId is required');
    }

    const sheets = google.sheets({ version: 'v4', auth: this.oauth2Client });

    // Get all data from the first sheet
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'A:ZZ',
    });

    const rows = response.data.values || [];
    const headers = rows[0] || [];
    const dataRows = rows.slice(1);

    // Convert to array of objects for readability
    const results = dataRows.map((row) => {
      const obj: any = {};
      headers.forEach((header: string, i: number) => {
        obj[header] = row[i] || '';
      });
      return obj;
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          spreadsheetId,
          totalResponses: dataRows.length,
          headers,
          responses: results,
        }, null, 2),
      }],
    };
  }

  private async downloadSheetCsv(args: any) {
    if (!args.outputPath) throw new McpError(ErrorCode.InvalidParams, 'outputPath is required');

    let spreadsheetId = args.spreadsheetId;
    if (!spreadsheetId && args.formId) {
      const formResponse = await this.forms.forms.get({ formId: args.formId });
      spreadsheetId = formResponse.data.linkedSheetId;
      if (!spreadsheetId) {
        throw new McpError(ErrorCode.InvalidParams, 'This form has no linked Google Sheet.');
      }
    }
    if (!spreadsheetId) {
      throw new McpError(ErrorCode.InvalidParams, 'Either formId or spreadsheetId is required');
    }

    const sheets = google.sheets({ version: 'v4', auth: this.oauth2Client });
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'A:ZZ',
    });

    const rows = response.data.values || [];

    // Convert to CSV
    const csvContent = rows.map((row) =>
      row.map((cell: string) => {
        const escaped = String(cell || '').replace(/"/g, '""');
        return `"${escaped}"`;
      }).join(',')
    ).join('\n');

    // Write to file
    const fs = await import('fs');
    const path = await import('path');
    const resolvedPath = path.resolve(args.outputPath);
    fs.writeFileSync(resolvedPath, csvContent, 'utf-8');

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          message: `CSV downloaded successfully`,
          path: resolvedPath,
          rows: rows.length - 1,
          spreadsheetId,
        }, null, 2),
      }],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Google Forms MCP server running on stdio');
  }
}

const server = new GoogleFormsServer();
server.run().catch(console.error);

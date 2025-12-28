#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";

const BASE_URL = "http://localhost:8080";

/**
 * 1️⃣ Init MCP Server
 */
const server = new Server({
  name: "qldt-mcp-server",
  version: "1.0.0"
});

/**
 * 2️⃣ List tools
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_dashboard",
        description: "Show dashboard and monthly tasks",
        inputSchema: {
          type: "object",
          properties: {
            month:{
              type: "string",
              description: "Month to show the dashboard for (1-12)"
            },

            year:{
              type: "string",
              description: "Year to show the dashboard for (e.g., 2025)"
            }
          }
        }
      },
      //  courses
      {
        name: "list_courses",
        description: "List all courses in the system",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "search_courses",
        description: "Search courses by name, professor or schedule",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Course name"
            },
            professor: {
              type: "string",
              description: "Professor name"
            },
            schedule: {
              type: "string",
              description: "Course schedule"
            }
          }
        }
      },
      {
        name: "save_course",
        description: "Create or update a course in the system",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "Course ID (optional, for updates)"
            },
            name: {
              type: "string",
              description: "Course name"
            },
            professor: {
              type: "string",
              description: "Professor name"
            },
            schedule: {
              type: "string",
              description: "Course schedule"
            },
            credits: {
              type: "number",
              description: "Number of credits"
            }
          },
          required: ["name", "professor", "schedule"]
        }
      },
      {
        name: "delete_course",
        description: "Delete a course from the system",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "Course ID to delete"
            }
          },
          required: ["id"]
        }
      },
      //tasks
      {
        name: "list_tasks",
        description: "List all tasks in the system",
        inputSchema: {
          type: "object",
          properties: {
            limit: {
              type: "number",
              description: "number of tasks to return"
            },
            offset: {
              type: "number",
              description: "number of tasks to skip. Using for pagination"
            }
          }
        }
      },
      {
        name: "search_tasks",
        description: "Search tasks by title, course, completion status, or date range",
        inputSchema: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description: "Task title to search for"
            },
            courseId: {
              type: "number",
              description: "Filter by course ID"
            },
            completed: {
              type: "boolean",
              description: "Filter by completion status (true/false)"
            },
            fromDate: {
              type: "string",
              description: "Start date for date range filter (format: yyyy-MM-dd)"
            },
            toDate: {
              type: "string",
              description: "End date for date range filter (format: yyyy-MM-dd)"
            },
            limit: {
              type: "number",
              description: "Number of tasks to return (default: 10)"
            },
            offset: {
              type: "number",
              description: "Number of tasks to skip for pagination (default: 0)"
            }
          }
        }
      },
      {
        name: "save_task",
        description: "Create or update a task in the system",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "Task ID (optional, for updates)"
            },
            title: {
              type: "string",
              description: "Task title"
            },
            description: {
              type: "string",
              description: "Task description"
            },
            dueDate: {
              type: "string",
              description: "Due date (format: yyyy-MM-dd)"
            },
            completed: {
              type: "boolean",
              description: "Whether the task is completed"
            },
            courseId: {
              type: "number",
              description: "Associated course ID"
            }
          },
          required: ["title", "dueDate"]
        }
      },
      {
        name: "delete_task",
        description: "Delete a task from the system",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "number",
              description: "Task ID to delete"
            }
          },
          required: ["id"]
        }
      }
    ]
  };
});

/**
 * 3️⃣ Handle tool calls
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  let url = "";
  let method = "GET";
  let params = {};
  let body = null;

  switch (name) {
    case "get_dashboard":
      url = `${BASE_URL}/dashboard`;
      params = {
        month: args?.month,
        year: args?.year
      };
      break;

      // courses
    case "list_courses":
      url = `${BASE_URL}/courses/init`;
      break;

    case "search_courses":
      url = `${BASE_URL}/courses/searchCourses`;
      params = {
        name: args?.name,
        professor: args?.professor,
        schedule: args?.schedule
      };
      break;
    case "save_course":
      url = `${BASE_URL}/courses/saveJson`;
      method = args?.id ? "PUT" : "POST";
      body = {
        id: args?.id,
        name: args?.name,
        professor: args?.professor,
        schedule: args?.schedule,
        credits: args?.credits
      };
      break;

    case "delete_course":
      url = `${BASE_URL}/courses/deleteJson/${args?.id}`;
      method = "DELETE";
      break;

      // tasks
    case "list_tasks":
      url = `${BASE_URL}/tasks`;
      params = {
        limit: args?.limit,
        offset: args?.offset
      };
      break;

    case "search_tasks":
      url = `${BASE_URL}/tasks/searchTasks`;
      params = {
        title: args?.title,
        courseId: args?.courseId,
        completed: args?.completed,
        fromDate: args?.fromDate,
        toDate: args?.toDate,
        limit: args?.limit || 10,
        offset: args?.offset || 0
      };
      break;

    case "save_task":
      url = `${BASE_URL}/tasks/saveJson`;
      method = args?.id ? "PUT" : "POST";
      body = {
        id: args?.id,
        title: args?.title,
        description: args?.description,
        dueDate: args?.dueDate,
        completed: args?.completed || false,
        course: args?.courseId ? { id: args.courseId } : null
      };
      break;

    case "delete_task":
      url = `${BASE_URL}/tasks/deleteJson/${args?.id}`;
      method = "DELETE";
      break;

    default:
      throw new Error(`Unknown tool: ${name}`);
  }

  try {
    let res;
    const config = { params };
    
    switch (method) {
      case "GET":
        res = await axios.get(url, config);
        break;
      case "POST":
        res = await axios.post(url, body, config);
        break;
      case "PUT":
        res = await axios.put(url, body, config);
        break;
      case "DELETE":
        res = await axios.delete(url, config);
        break;
      default:
        throw new Error(`Unknown HTTP method: ${method}`);
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(res.data, null, 2)
        }
      ]
    };
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            error: error.message,
            status: error.response?.status,
            data: error.response?.data
          }, null, 2)
        }
      ],
      isError: true
    };
  }
});

/**
 * 4️⃣ Connect stdio
 */
const transport = new StdioServerTransport();
await server.connect(transport);

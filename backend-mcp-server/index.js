#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";

const BASE_URL = "http://localhost:8080";

/**
 * 1️⃣ Init MCP Server
 */
const server = new Server(
  {
    name: "qldt-mcp-server",
    version: "2.0.0"
  },
  {
    capabilities: {
      tools: {},
      resources: {},
      prompts: {}
    }
  }
);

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
 * ═══════════════════════════════════════════════════════════
 * 4️⃣ RESOURCES - MAPPING TRỰC TIẾP TỪ CODE GỐC
 * ═══════════════════════════════════════════════════════════
 * 
 * Chuyển đổi từ tools cũ → resources mới:
 * - get_dashboard        → qldt://dashboard
 * - list_courses         → qldt://courses
 * - search_courses       → qldt://courses/search
 * - list_tasks           → qldt://tasks
 * - search_tasks         → qldt://tasks/search
 */
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      // DASHBOARD
      {
        uri: "qldt://dashboard",
        name: "Dashboard",
        description: "Show dashboard and monthly tasks. Supports optional month and year parameters.",
        mimeType: "application/json"
      },
      
      // COURSES
      {
        uri: "qldt://courses",
        name: "All Courses",
        description: "List all courses in the system (from /courses/init endpoint)",
        mimeType: "application/json"
      },
      {
        uri: "qldt://courses/search",
        name: "Search Courses",
        description: "Search courses by name, professor or schedule (from /courses/searchCourses endpoint)",
        mimeType: "application/json"
      },
      
      // TASKS
      {
        uri: "qldt://tasks",
        name: "All Tasks",
        description: "List all tasks in the system. Supports optional limit and offset for pagination (from /tasks endpoint)",
        mimeType: "application/json"
      },
      {
        uri: "qldt://tasks/search",
        name: "Search Tasks",
        description: "Search tasks by title, course, completion status, or date range (from /tasks/searchTasks endpoint)",
        mimeType: "application/json"
      }
    ]
  };
});

/**
 * 5️⃣ Read Resource Handler
 * 
 * Map MCP URIs → Backend API endpoints chính xác
 */
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const uri = request.params.uri;

  try {
    let url = "";
    let params = {};

    // Parse URI and extract parameters
    const [baseUri, queryString] = uri.split('?');
    
    if (queryString) {
      queryString.split('&').forEach(param => {
        const [key, value] = param.split('=');
        if (value) {
          params[key] = decodeURIComponent(value);
        }
      });
    }

    // ═════════════════════════════════════════════
    // DASHBOARD: GET /dashboard
    // ═════════════════════════════════════════════
    if (baseUri === "qldt://dashboard") {
      url = `${BASE_URL}/dashboard`;
      // Nếu không có params, dùng tháng/năm hiện tại
      if (!params.month || !params.year) {
        const now = new Date();
        params.month = params.month || (now.getMonth() + 1).toString();
        params.year = params.year || now.getFullYear().toString();
      }
    }
    
    // ═════════════════════════════════════════════
    // COURSES: GET /courses/init
    // ═════════════════════════════════════════════
    else if (baseUri === "qldt://courses") {
      url = `${BASE_URL}/courses/init`;
      // API này không cần params
      params = {};
    }
    
    // ═════════════════════════════════════════════
    // SEARCH COURSES: GET /courses/searchCourses
    // ═════════════════════════════════════════════
    else if (baseUri === "qldt://courses/search") {
      url = `${BASE_URL}/courses/searchCourses`;
      // params đã được parse từ query string
      // có thể có: name, professor, schedule
    }
    
    // ═════════════════════════════════════════════
    // TASKS: GET /tasks
    // ═════════════════════════════════════════════
    else if (baseUri === "qldt://tasks") {
      url = `${BASE_URL}/tasks`;
      // params có thể có: limit, offset
    }
    
    // ═════════════════════════════════════════════
    // SEARCH TASKS: GET /tasks/searchTasks
    // ═════════════════════════════════════════════
    else if (baseUri === "qldt://tasks/search") {
      url = `${BASE_URL}/tasks/searchTasks`;
      // params có thể có: title, courseId, completed, fromDate, toDate, limit, offset
      
      // Convert string 'true'/'false' to boolean
      if (params.completed !== undefined) {
        params.completed = params.completed === 'true';
      }
      
      // Convert courseId to number
      if (params.courseId) {
        params.courseId = parseInt(params.courseId);
      }
      
      // Set default limit if not provided
      if (!params.limit) {
        params.limit = 10;
      }
      if (!params.offset) {
        params.offset = 0;
      }
    }
    
    else {
      throw new Error(`Unknown resource URI: ${uri}`);
    }

    // Execute API call
    const res = await axios.get(url, { params });

    return {
      contents: [
        {
          uri: uri,
          mimeType: "application/json",
          text: JSON.stringify(res.data, null, 2)
        }
      ]
    };
  } catch (error) {
    throw new Error(`Failed to read resource ${uri}: ${error.message}`);
  }
});

/**
 * ═══════════════════════════════════════════════════════════
 * 6️⃣ PROMPTS - DỰA TRÊN RESOURCES THẬT
 * ═══════════════════════════════════════════════════════════
 */
server.setRequestHandler(ListPromptsRequestSchema, async () => {
  return {
    prompts: [
      {
        name: "weekly_review",
        description: "Generate comprehensive weekly study review with dashboard, upcoming and overdue tasks",
        arguments: []
      },
      {
        name: "study_progress",
        description: "Analyze overall study progress with completion rates and course distribution",
        arguments: []
      },
      {
        name: "overdue_check",
        description: "Find and analyze all overdue tasks with priority recommendations",
        arguments: []
      },
      {
        name: "upcoming_tasks",
        description: "Show tasks due in the next 7 days organized by date",
        arguments: []
      },
      {
        name: "course_summary",
        description: "Summarize all courses with their associated tasks and completion status",
        arguments: []
      }
    ]
  };
});

/**
 * 7️⃣ Get Prompt Handler
 */
server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name } = request.params;
  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  if (name === "weekly_review") {
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Generate a comprehensive weekly study review:

1. **Dashboard Overview**
   - Read: qldt://dashboard?month=${currentMonth}&year=${currentYear}
   - Summarize key statistics

2. **All Current Tasks**
   - Read: qldt://tasks?limit=100
   - Categorize into: completed, upcoming (due within 7 days), overdue

3. **Upcoming Tasks (Next 7 Days)**
   - Read: qldt://tasks/search?fromDate=${today}&toDate=${nextWeek}&completed=false
   - List with due dates
   - Highlight urgent ones (due within 2 days) with 🔴

4. **Overdue Tasks**
   - Read: qldt://tasks/search?toDate=${today}&completed=false
   - Calculate days overdue for each
   - Mark as ⚠️

5. **Completion Analysis**
   - From tasks data, calculate:
     * Total tasks
     * Completed vs incomplete
     * Completion rate percentage

6. **Course Breakdown**
   - Read: qldt://courses
   - For each course, count associated tasks

7. **Recommendations**
   - Which tasks to prioritize this week
   - Time management suggestions

Format with clear sections, emojis for visual clarity, and actionable insights.`
          }
        }
      ]
    };
  }

  if (name === "study_progress") {
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Analyze overall study progress:

1. **Get All Data**
   - Read: qldt://courses
   - Read: qldt://tasks?limit=1000

2. **Overall Statistics**
   - Calculate:
     * Total courses
     * Total tasks
     * Tasks completed vs incomplete
     * Overall completion rate

3. **Course Distribution**
   - For each course, count:
     * Total tasks for that course
     * Completed tasks
     * Completion rate per course

4. **Time Analysis**
   - Read: qldt://tasks/search?toDate=${today}&completed=false
   - Count overdue tasks
   - Read: qldt://tasks/search?fromDate=${today}&toDate=${nextWeek}
   - Count upcoming tasks

5. **Performance Insights**
   - Best performing courses (high completion)
   - Courses needing attention (many incomplete/overdue)
   - Overall time management assessment

6. **Recommendations**
   - Focus areas
   - Workload balance suggestions

Present with progress indicators and clear metrics.`
          }
        }
      ]
    };
  }

  if (name === "overdue_check") {
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Analyze all overdue tasks as of ${today}:

1. **Get Overdue Tasks**
   - Read: qldt://tasks/search?toDate=${today}&completed=false
   - These are all incomplete tasks with due date before today

2. **Get Course Information**
   - Read: qldt://courses
   - To map course IDs to course names

3. **For Each Overdue Task**
   - Show:
     * Task title
     * Due date
     * Days overdue (calculate from ${today})
     * Associated course name

4. **Priority Classification**
   - 🔴 Critical (7+ days overdue)
   - 🟡 High (3-6 days overdue)
   - 🟢 Medium (1-2 days overdue)

5. **Group by Course**
   - Organize overdue tasks by course
   - Identify which course has most overdue items

6. **Action Plan**
   - Prioritize by urgency
   - Suggest catch-up schedule
   - Identify patterns

Format with clear priorities and visual indicators.`
          }
        }
      ]
    };
  }

  if (name === "upcoming_tasks") {
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Show tasks coming up in the next 7 days:

1. **Get Upcoming Tasks**
   - Read: qldt://tasks/search?fromDate=${today}&toDate=${nextWeek}&completed=false

2. **Get Course Names**
   - Read: qldt://courses
   - To show course name for each task

3. **Organize by Due Date**
   - Group tasks by due date
   - Sort chronologically

4. **For Each Day**
   - Show:
     * Date
     * Tasks due that day
     * Course name
     * Priority (🔴 if due in 1-2 days, 🟡 if 3-4 days, 🟢 if 5-7 days)

5. **Summary**
   - Total upcoming tasks
   - Busiest days
   - Recommended prep time

Format as a weekly calendar view with clear daily sections.`
          }
        }
      ]
    };
  }

  if (name === "course_summary") {
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Summarize all courses and their tasks:

1. **Get All Courses**
   - Read: qldt://courses

2. **Get All Tasks**
   - Read: qldt://tasks?limit=1000

3. **For Each Course**
   - Show:
     * Course name
     * Professor
     * Schedule
     * Credits
     * Total tasks (filter tasks by courseId)
     * Completed tasks count
     * Incomplete tasks count
     * Completion rate
     * Status indicator (✅ if >80%, ⚠️ if <50%)

4. **Overall Summary**
   - Total courses
   - Average tasks per course
   - Overall progress

5. **Recommendations**
   - Courses needing more attention
   - Well-managed courses

Present as structured course report with clear metrics for each course.`
          }
        }
      ]
    };
  }

  throw new Error(`Unknown prompt: ${name}`);
});

/**
 * 8️⃣ Connect stdio
 */
const transport = new StdioServerTransport();
await server.connect(transport);

console.error("✅ QLDT MCP Server v2.0.0 started");
console.error("📊 9 Tools | 5 Resources | 5 Prompts");
console.error("🔗 Resources map directly to your Spring Boot APIs");
import axios from "axios";
import { ClassInfo, LectureInfo } from "@shared/types";

const BASE_URL = "http://localhost:3001";
const MOCK_TOKEN_PREFIX = "mock-dev-token-";

class SessionExpiredError extends Error {
  constructor(message = "Session expired") {
    super(message);
    this.name = "SessionExpiredError";
  }
}

const mockClasses: ClassInfo[] = [
  { id: "1", name: "Toán 10A1", externalId: "class-1" },
  { id: "2", name: "Toán 10A2", externalId: "class-2" },
  { id: "3", name: "Toán 11B1", externalId: "class-3" },
];

const mockLecturesByClassId: Record<string, LectureInfo[]> = {
  "1": [
    {
      id: "1",
      name: "Bài 1: Hàm số bậc nhất",
      externalId: "lecture-1",
      classId: "1",
    },
    {
      id: "2",
      name: "Bài 2: Hàm số bậc hai",
      externalId: "lecture-2",
      classId: "1",
    },
    {
      id: "3",
      name: "Bài 3: Phương trình bậc hai",
      externalId: "lecture-3",
      classId: "1",
    },
  ],
  "2": [
    {
      id: "4",
      name: "Bài 1: Hàm số bậc nhất",
      externalId: "lecture-4",
      classId: "2",
    },
    {
      id: "5",
      name: "Bài 2: Hàm số bậc hai",
      externalId: "lecture-5",
      classId: "2",
    },
    {
      id: "6",
      name: "Bài 3: Phương trình bậc hai",
      externalId: "lecture-6",
      classId: "2",
    },
  ],
  "3": [
    {
      id: "7",
      name: "Bài 1: Hàm số bậc nhất",
      externalId: "lecture-7",
      classId: "3",
    },
    {
      id: "8",
      name: "Bài 2: Hàm số bậc hai",
      externalId: "lecture-8",
      classId: "3",
    },
    {
      id: "9",
      name: "Bài 3: Phương trình bậc hai",
      externalId: "lecture-9",
      classId: "3",
    },
  ],
};

function isMockToken(accessToken: string): boolean {
  return accessToken.startsWith(MOCK_TOKEN_PREFIX);
}

function summarizeResponse(data: unknown): unknown {
  if (Array.isArray(data)) {
    return {
      count: data.length,
      sample: data.slice(0, 3),
    };
  }

  if (data && typeof data === "object") {
    return data;
  }

  return data;
}

function logRequest(url: string) {
  console.log("[catalog] request", { url });
}

function logResponse(url: string, status: number, data: unknown) {
  console.log("[catalog] response", {
    url,
    status,
    data: summarizeResponse(data),
  });
}

function logMockResponse(url: string, data: unknown) {
  console.log("[catalog] response", {
    url,
    status: 200,
    data: summarizeResponse(data),
    source: "mock",
  });
}

function handleApiError(error: unknown): never {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const url = error.config?.url || "unknown";

    console.error("[catalog] error", {
      url,
      status,
      data: summarizeResponse(error.response?.data),
    });

    if (status === 401) {
      throw new SessionExpiredError("Backend access token expired or invalid");
    }
  }

  throw error;
}

export async function fetchClasses(accessToken: string): Promise<ClassInfo[]> {
  const url = `${BASE_URL}/teacher-catalog/classes`;
  logRequest(url);

  if (isMockToken(accessToken)) {
    logMockResponse(url, mockClasses);
    return mockClasses;
  }

  try {
    const response = await axios.get<ClassInfo[]>(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    logResponse(url, response.status, response.data);
    return response.data.map((item) => ({
      id: item.id,
      name: item.name,
      externalId: item.externalId,
    }));
  } catch (error) {
    handleApiError(error);
  }
}

export async function fetchLectures(
  accessToken: string,
  classId: string,
): Promise<LectureInfo[]> {
  const url = `${BASE_URL}/teacher-catalog/classes/${classId}/lectures`;
  logRequest(url);

  if (isMockToken(accessToken)) {
    const lectures = mockLecturesByClassId[classId] || [];
    logMockResponse(url, lectures);
    return lectures;
  }

  try {
    const response = await axios.get<Omit<LectureInfo, "classId">[]>(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    logResponse(url, response.status, response.data);
    return response.data.map((item) => ({
      id: item.id,
      name: item.name,
      externalId: item.externalId,
      classId,
    }));
  } catch (error) {
    handleApiError(error);
  }
}

export { SessionExpiredError };

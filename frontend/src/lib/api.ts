export type ApiUser = {
  id: number;
  name: string;
  email: string;
};

export type ApiError = {
  message: string;
  errors?: Record<string, string[]>;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
};

export type RegisterResponse = {
  message: string;
  user: ApiUser;
  token: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type LoginResponse = {
  message: string;
  user: ApiUser;
  token: string;
};

export type MessageResponse = {
  message: string;
  data: null;
};

export type MeResponse = {
  message: string;
  data: ApiUser;
};

export type Department = {
  id: number;
  name: string;
};

export type Course = {
  id: number;
  course_name: string;
  course_code: string;
};

export type StudentProfile = {
  id: number;
  address: string;
  phone: string;
} | null;

export type Student = {
  id: number;
  name: string;
  email: string;
  department_id: number;
  department: Department | null;
  profile: StudentProfile;
  courses: Course[];
};

export type StudentPayload = {
  name: string;
  email: string;
  department_id: number;
};

export type StudentResponse = {
  message: string;
  data: Student;
};

export type StudentsResponse = {
  message?: string;
  data: Student[];
};

export type DepartmentsResponse = {
  message?: string;
  data: Department[];
};

export type CoursesResponse = {
  message?: string;
  data: Course[];
};

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await readAuthToken();

  const response = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => null)) as
    | T
    | ApiError
    | null;

  if (!response.ok) {
    const error = (data ?? { message: "Request failed." }) as ApiError;
    throw error;
  }

  return data as T;
}

let authTokenReader: () => Promise<string | null> = async () => null;

export function setAuthTokenReader(reader: () => Promise<string | null>): void {
  authTokenReader = reader;
}

async function readAuthToken(): Promise<string | null> {
  return authTokenReader();
}

export function register(payload: RegisterPayload) {
  return request<RegisterResponse>("/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload: LoginPayload) {
  return request<LoginResponse>("/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logout() {
  return request<MessageResponse>("/logout", { method: "POST" });
}

export function getMe() {
  return request<MeResponse>("/me");
}

export function listStudents() {
  return request<StudentsResponse>("/students");
}

export function createStudent(payload: StudentPayload) {
  return request<StudentResponse>("/students", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateStudent(id: number, payload: StudentPayload) {
  return request<StudentResponse>(`/students/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteStudent(id: number) {
  return request<MessageResponse>(`/students/${id}`, { method: "DELETE" });
}

export function listDepartments() {
  return request<DepartmentsResponse>("/departments");
}

export function createDepartment(name: string) {
  return request<{ message: string; data: Department }>("/departments", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function listCourses() {
  return request<CoursesResponse>("/courses");
}

export function createCourse(courseName: string, courseCode: string) {
  return request<{ message: string; data: Course }>("/courses", {
    method: "POST",
    body: JSON.stringify({
      course_name: courseName,
      course_code: courseCode,
    }),
  });
}

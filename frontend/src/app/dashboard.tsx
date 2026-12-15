import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  createCourse,
  createDepartment,
  createStudent,
  listCourses,
  listDepartments,
  listStudents,
  updateStudent,
  deleteStudent,
  type ApiError,
  type Course,
  type Department,
  type Student,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";

type StudentForm = {
  name: string;
  email: string;
  department_id: string;
};

type DepartmentForm = {
  name: string;
};

type CourseForm = {
  course_name: string;
  course_code: string;
};

const initialStudentForm: StudentForm = {
  name: "",
  email: "",
  department_id: "",
};

const initialDepartmentForm: DepartmentForm = {
  name: "",
};

const initialCourseForm: CourseForm = {
  course_name: "",
  course_code: "",
};

function getErrorMessage(error: unknown, fallback: string): string {
  const apiError = error as ApiError;
  return apiError.message ?? fallback;
}

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [studentForm, setStudentForm] = useState<StudentForm>(initialStudentForm);
  const [departmentForm, setDepartmentForm] = useState<DepartmentForm>(initialDepartmentForm);
  const [courseForm, setCourseForm] = useState<CourseForm>(initialCourseForm);
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingStudent, setIsSavingStudent] = useState(false);
  const [isSavingDepartment, setIsSavingDepartment] = useState(false);
  const [isSavingCourse, setIsSavingCourse] = useState(false);
  const [deletingStudentId, setDeletingStudentId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [studentResponse, departmentResponse, courseResponse] = await Promise.all([
      listStudents(),
      listDepartments(),
      listCourses(),
    ]);

    setStudents(studentResponse.data);
    setDepartments(departmentResponse.data);
    setCourses(courseResponse.data);

    setStudentForm((current) => ({
      ...current,
      department_id:
        current.department_id ||
        (departmentResponse.data.length > 0
          ? String(departmentResponse.data[0].id)
          : ""),
    }));
  }, []);

  useEffect(() => {
    let isActive = true;

    async function initialLoad() {
      try {
        await loadData();
      } catch (error) {
        if (isActive) {
          setMessage(getErrorMessage(error, "Unable to load data."));
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void initialLoad();

    return () => {
      isActive = false;
    };
  }, [loadData]);

  async function handleRefresh() {
    setIsRefreshing(true);
    try {
      await loadData();
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to refresh data."));
    } finally {
      setIsRefreshing(false);
    }
  }

  function startEditing(student: Student) {
    setEditingStudentId(student.id);
    setStudentForm({
      name: student.name,
      email: student.email,
      department_id: String(student.department_id),
    });
    setMessage(null);
  }

  function resetStudentForm() {
    setEditingStudentId(null);
    setStudentForm({
      ...initialStudentForm,
      department_id:
        departments.length > 0 ? String(departments[0].id) : "",
    });
  }

  async function handleStudentSubmit() {
    if (!studentForm.name.trim() || !studentForm.email.trim() || !studentForm.department_id) {
      setMessage("Name, email, and department are required.");
      return;
    }

    setIsSavingStudent(true);
    setMessage(null);

    try {
      const payload = {
        name: studentForm.name.trim(),
        email: studentForm.email.trim(),
        department_id: Number(studentForm.department_id),
      };

      if (editingStudentId) {
        await updateStudent(editingStudentId, payload);
        setMessage("Student updated successfully.");
      } else {
        await createStudent(payload);
        setMessage("Student created successfully.");
      }

      resetStudentForm();
      await loadData();
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to save student."));
    } finally {
      setIsSavingStudent(false);
    }
  }

  async function performDelete(student: Student) {
    setDeletingStudentId(student.id);
    setMessage(null);

    try {
      await deleteStudent(student.id);
      setMessage("Student deleted successfully.");
      await loadData();
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to delete student."));
    } finally {
      setDeletingStudentId(null);
    }
  }

  function handleDelete(student: Student) {
    if (Platform.OS === "web") {
      if (globalThis.confirm(`Delete ${student.name}?`)) {
        void performDelete(student);
      }
      return;
    }

    Alert.alert("Delete student", `Delete ${student.name}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => void performDelete(student),
      },
    ]);
  }

  async function handleDepartmentSubmit() {
    if (!departmentForm.name.trim()) {
      setMessage("Department name is required.");
      return;
    }

    setIsSavingDepartment(true);
    setMessage(null);

    try {
      await createDepartment(departmentForm.name.trim());
      setDepartmentForm(initialDepartmentForm);
      setMessage("Department created successfully.");
      await loadData();
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to create department."));
    } finally {
      setIsSavingDepartment(false);
    }
  }

  async function handleCourseSubmit() {
    if (!courseForm.course_name.trim() || !courseForm.course_code.trim()) {
      setMessage("Course name and code are required.");
      return;
    }

    setIsSavingCourse(true);
    setMessage(null);

    try {
      await createCourse(courseForm.course_name.trim(), courseForm.course_code.trim());
      setCourseForm(initialCourseForm);
      setMessage("Course created successfully.");
      await loadData();
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to create course."));
    } finally {
      setIsSavingCourse(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      setMessage(getErrorMessage(error, "Unable to log out."));
    }
  }

  if (isLoading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Dashboard</Text>
            <Text style={styles.subtitle}>Signed in as {user?.email ?? user?.name}</Text>
          </View>
          <Pressable style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>

        {message ? <Text style={styles.message}>{message}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {editingStudentId ? "Edit student" : "Create student"}
          </Text>

          <Field
            label="Name"
            value={studentForm.name}
            onChangeText={(value) =>
              setStudentForm((current) => ({ ...current, name: value }))
            }
            placeholder="Student name"
          />

          <Field
            label="Email"
            value={studentForm.email}
            onChangeText={(value) =>
              setStudentForm((current) => ({ ...current, email: value }))
            }
            placeholder="student@example.com"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Department</Text>
          <View style={styles.selectRow}>
            {departments.map((department) => (
              <Pressable
                key={department.id}
                style={[
                  styles.chip,
                  studentForm.department_id === String(department.id)
                    ? styles.chipActive
                    : null,
                ]}
                onPress={() =>
                  setStudentForm((current) => ({
                    ...current,
                    department_id: String(department.id),
                  }))
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    studentForm.department_id === String(department.id)
                      ? styles.chipTextActive
                      : null,
                  ]}
                >
                  {department.name}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={[styles.button, isSavingStudent && styles.buttonDisabled]}
            onPress={handleStudentSubmit}
            disabled={isSavingStudent}
          >
            {isSavingStudent ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>
                {editingStudentId ? "Update student" : "Create student"}
              </Text>
            )}
          </Pressable>

          {editingStudentId ? (
            <Pressable style={styles.secondaryButton} onPress={resetStudentForm}>
              <Text style={styles.secondaryButtonText}>Cancel edit</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Students ({students.length})</Text>
          {students.length === 0 ? (
            <Text style={styles.emptyText}>No students yet.</Text>
          ) : (
            students.map((student) => (
              <View key={student.id} style={styles.studentRow}>
                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>{student.name}</Text>
                  <Text style={styles.studentDetail}>{student.email}</Text>
                  <Text style={styles.studentDetail}>
                    {student.department?.name ?? "No department"}
                  </Text>
                  <Text style={styles.studentDetail}>
                    Courses:{" "}
                    {student.courses.length > 0
                      ? student.courses.map((course) => course.course_name).join(", ")
                      : "None"}
                  </Text>
                </View>
                <View style={styles.rowActions}>
                  <Pressable style={styles.smallButton} onPress={() => startEditing(student)}>
                    <Text style={styles.smallButtonText}>Edit</Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.smallButton,
                      styles.deleteButton,
                      deletingStudentId === student.id ? styles.buttonDisabled : null,
                    ]}
                    disabled={deletingStudentId === student.id}
                    onPress={() => handleDelete(student)}
                  >
                    <Text style={styles.smallButtonText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create department</Text>
          <Field
            label="Name"
            value={departmentForm.name}
            onChangeText={(value) =>
              setDepartmentForm({ name: value })
            }
            placeholder="Department name"
          />
          <Pressable
            style={[styles.button, isSavingDepartment && styles.buttonDisabled]}
            onPress={handleDepartmentSubmit}
            disabled={isSavingDepartment}
          >
            {isSavingDepartment ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Create department</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Departments</Text>
          {departments.map((department) => (
            <Text key={department.id} style={styles.listItem}>
              {department.name}
            </Text>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create course</Text>
          <Field
            label="Course name"
            value={courseForm.course_name}
            onChangeText={(value) =>
              setCourseForm((current) => ({ ...current, course_name: value }))
            }
            placeholder="Course name"
          />
          <Field
            label="Course code"
            value={courseForm.course_code}
            onChangeText={(value) =>
              setCourseForm((current) => ({ ...current, course_code: value }))
            }
            placeholder="CS101"
          />
          <Pressable
            style={[styles.button, isSavingCourse && styles.buttonDisabled]}
            onPress={handleCourseSubmit}
            disabled={isSavingCourse}
          >
            {isSavingCourse ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Create course</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Courses</Text>
          {courses.length === 0 ? (
            <Text style={styles.emptyText}>No courses yet.</Text>
          ) : (
            courses.map((course) => (
              <Text key={course.id} style={styles.listItem}>
                {course.course_name} ({course.course_code})
              </Text>
            ))
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: "default" | "email-address";
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8a8a8a"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType={keyboardType}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f5f7fb",
  },
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    padding: 20,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#111827",
  },
  subtitle: {
    color: "#6b7280",
    fontSize: 13,
    marginTop: 4,
  },
  logoutButton: {
    backgroundColor: "#e5e7eb",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  logoutText: {
    color: "#111827",
    fontWeight: "600",
  },
  message: {
    color: "#1f2937",
    backgroundColor: "#eef2ff",
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    gap: 12,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 14 : 10,
    fontSize: 16,
    color: "#111827",
    backgroundColor: "#ffffff",
  },
  selectRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#ffffff",
  },
  chipActive: {
    borderColor: "#1d4ed8",
    backgroundColor: "#1d4ed8",
  },
  chipText: {
    color: "#374151",
    fontSize: 13,
  },
  chipTextActive: {
    color: "#ffffff",
  },
  button: {
    backgroundColor: "#1d4ed8",
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  secondaryButton: {
    alignItems: "center",
    paddingVertical: 8,
  },
  secondaryButtonText: {
    color: "#1d4ed8",
    fontWeight: "600",
  },
  studentRow: {
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingTop: 12,
    gap: 10,
  },
  studentInfo: {
    gap: 2,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  studentDetail: {
    color: "#6b7280",
    fontSize: 13,
  },
  rowActions: {
    flexDirection: "row",
    gap: 8,
  },
  smallButton: {
    backgroundColor: "#eef2ff",
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  deleteButton: {
    backgroundColor: "#fee2e2",
  },
  smallButtonText: {
    color: "#1d4ed8",
    fontWeight: "600",
    fontSize: 13,
  },
  emptyText: {
    color: "#6b7280",
    fontSize: 14,
  },
  listItem: {
    color: "#374151",
    fontSize: 14,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingTop: 8,
  },
});

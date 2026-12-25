"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MANUAL_CATEGORY_OPTIONS } from "@/features/tasks/constants/category-config";
import { getErrorMessage } from "@/features/tasks/hooks/use-task";
import { createTask, deleteTask, updateTask } from "@/features/tasks/services/task-service";
import { TaskSourceNotice } from "@/features/task-sources/components/task-source-info";
import { cn } from "@/lib/utils";
import type { CreateTaskInput, Task, TaskCategory } from "@/features/tasks/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarDays, FileText, ListTodo, Tag, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";

import { z } from "zod";

const taskSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi"),
  description: z.string(),
  category: z.enum(["Kuliah", "Organisasi", "Praktikum", "Personal", "Lainnya"]),
  due_date: z.string(), // format yyyy-MM-dd dari <input type="date">
});

type TaskFormValues = z.infer<typeof taskSchema>;

const EMPTY_VALUES: TaskFormValues = {
  title: "",
  description: "",
  category: "Kuliah",
  due_date: "",
};

interface TaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
  /** Tanggal awal (yyyy-MM-dd) untuk tugas baru, mis. saat sel kalender diklik */
  defaultDueDate?: string | null;
  /** Dipanggil setelah tugas berhasil dibuat/diubah/dihapus, mis. () => refresh({ silent: true }) */
  onSuccess?: () => void | Promise<void>;
}

export default function TaskModal({
  open,
  onOpenChange,
  task,
  defaultDueDate,
  onSuccess,
}: TaskModalProps) {
  const isEditing = !!task;
  /** Tugas dari Google Sheets: hanya kategorinya yang bisa diubah di sini. */
  const isFromSheet = Boolean(task?.source_id);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema) as Resolver<TaskFormValues>,
    defaultValues: EMPTY_VALUES,
  });

  const watchCategory = watch("category");

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);

    if (task) {
      reset({
        title: task.title,
        description:
          task.description?.replace(/\n*<!--gcal:[^>]+-->/g, "").trim() || "",
        category: task.category,
        due_date: task.due_date ? format(new Date(task.due_date), "yyyy-MM-dd") : "",
      });
    } else {
      reset({ ...EMPTY_VALUES, due_date: defaultDueDate ?? "" });
    }
  }, [task, open, defaultDueDate, reset]);

  const onSubmit = useCallback(
    async (values: TaskFormValues) => {
      setSubmitError(null);

      const payload: CreateTaskInput = {
        title: values.title,
        description: values.description,
        category: values.category,
        due_date: values.due_date || null,
        sync_to_calendar: true,
      };

      try {
        if (task && isFromSheet) {
          await updateTask(task.id, { category: values.category });
          await onSuccess?.();
          onOpenChange(false);
          toast.success("Tugas berhasil diperbarui!");
          return;
        }

        let savedTask: Task;
        if (isEditing && task) {
          savedTask = await updateTask(task.id, payload);
        } else {
          savedTask = await createTask(payload);
        }
        await onSuccess?.();
        onOpenChange(false);

        if (payload.due_date) {
          if (savedTask.google_event_id) {
            toast.success("Tugas berhasil disimpan & dipost ke Google Calendar!");
          } else if (savedTask._gcal_error) {
            toast.warning(
              `Tugas disimpan, tapi gagal sinkron ke kalender: ${savedTask._gcal_error}`
            );
          } else {
            toast.info(
              "Tugas disimpan di Nabatu. Untuk memposting ke Google Calendar, pastikan akun Google sudah terhubung di Pengaturan."
            );
          }
        } else {
          toast.success(
            isEditing ? "Tugas berhasil diperbarui!" : "Tugas baru berhasil dibuat!"
          );
        }
      } catch (err) {
        setSubmitError(getErrorMessage(err));
      }
    },
    [isEditing, isFromSheet, task, onSuccess, onOpenChange]
  );

  const handleDelete = useCallback(async () => {
    if (!task) return;
    setIsDeleting(true);
    setSubmitError(null);

    try {
      const { calendarWarning } = await deleteTask(task.id);
      setDeleteDialogOpen(false);
      await onSuccess?.();
      onOpenChange(false);
      if (calendarWarning) toast.warning(calendarWarning, { duration: 10000 });
      else toast.success("Tugas berhasil dihapus.");
    } catch (err) {
      setDeleteDialogOpen(false);
      setSubmitError(getErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  }, [task, onSuccess, onOpenChange]);

  const isPending = isSubmitting || isDeleting;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl border border-border/80 bg-card shadow-2xl rounded-2xl overflow-hidden">
          <DialogHeader className="bg-card text-foreground border-b border-border/60 px-6 py-5 pr-14 shadow-none">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-xs">
                <ListTodo className="size-5 text-primary" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-xl font-bold text-foreground tracking-tight">
                  {isEditing ? "Ubah Tugas" : "Tambah Tugas Baru"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {isFromSheet
                    ? "Tugas ini berasal dari Google Sheets. Di sini Anda bisa mengubah kategorinya."
                    : isEditing
                    ? "Perbarui rincian, tenggat waktu, atau kategori tugas ini."
                    : "Atur agenda baru agar terjadwal dan terpantau dengan rapi."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogBody className="bg-card px-6 py-5 sm:px-7 sm:py-6 border-none">
            <form onSubmit={handleSubmit(onSubmit)} className="gap-5 flex flex-col">
              {task && isFromSheet && <TaskSourceNotice task={task} />}

              {/* Title */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <ListTodo className="h-4 w-4 text-muted-foreground" />
                  <span>Judul Tugas</span>
                  <span className="text-rose-500 text-xs">*</span>
                </Label>

                <Input
                  placeholder="Contoh: Menyelesaikan laporan praktikum atau tugas akhir..."
                  className="h-11 rounded-xl bg-background border-border text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-ring text-sm transition-all"
                  readOnly={isFromSheet}
                  {...register("title")}
                />

                {errors.title && (
                  <p className="text-xs text-rose-500 font-medium">{errors.title.message}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span>Deskripsi</span>
                  <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </Label>

                <Textarea
                  placeholder={
                    isFromSheet
                      ? "Tidak ada deskripsi"
                      : "Tambahkan detail, catatan, atau checklist tugas di sini..."
                  }
                  rows={3}
                  readOnly={isFromSheet}
                  className="min-h-24 resize-none rounded-xl bg-background border-border text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-ring text-sm transition-all"
                  {...register("description")}
                />
              </div>

              {/* Category & Due date */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Date */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <CalendarDays className="h-4 w-4 text-muted-foreground" />
                    <span>Tenggat Waktu</span>
                  </Label>

                  <Input
                    type="date"
                    readOnly={isFromSheet}
                    className="h-11 rounded-xl bg-background border-border text-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-ring text-sm transition-all"
                    {...register("due_date")}
                  />
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <span>Kategori</span>
                  </Label>

                  <Select
                    value={watchCategory}
                    onValueChange={value =>
                      setValue("category", value as TaskCategory, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger className="h-11 rounded-xl bg-background border-border text-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-ring text-sm w-full transition-all">
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>

                    <SelectContent className="bg-popover border-border text-popover-foreground shadow-2xl rounded-xl p-1.5">
                      {MANUAL_CATEGORY_OPTIONS.map(option => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className="text-popover-foreground hover:bg-muted focus:bg-muted focus:text-foreground cursor-pointer py-2 rounded-lg transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className={cn("size-2 rounded-full shrink-0", option.dotColor)} />
                            <span className="font-medium text-foreground">{option.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Google Calendar Sync Indicator */}
              <div
                hidden={isFromSheet}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/40 p-3.5 transition-all [&[hidden]]:hidden"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <CalendarDays className="size-4 text-primary" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-foreground">
                      Sinkronkan ke Google Calendar
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Event otomatis dibuat di Google Calendar saat tanggal tenggat diisi
                    </span>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-[#A3BE8C] dark:border-[#A3BE8C]/40 dark:bg-[#A3BE8C]/15">
                  Otomatis
                </span>
              </div>

              {/* Server error */}
              {submitError && (
                <p role="alert" className="text-sm text-rose-500 font-medium">
                  {submitError}
                </p>
              )}

              {/* Footer */}
              <DialogFooter className="pt-3 border-t border-border/40 mt-1 flex sm:flex-row items-center justify-between gap-3">
                {isEditing ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => setDeleteDialogOpen(true)}
                    className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-[#BF616A] dark:hover:bg-[#BF616A]/15 dark:hover:text-[#BF616A] rounded-xl h-10 px-3.5 text-xs font-medium cursor-pointer"
                  >
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    Hapus tugas
                  </Button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => onOpenChange(false)}
                    className="flex-1 sm:flex-initial rounded-xl h-10 px-4 text-sm font-medium border-border text-foreground hover:bg-muted cursor-pointer"
                  >
                    Batal
                  </Button>

                  <Button
                    type="submit"
                    disabled={isPending}
                    className="flex-1 sm:flex-initial rounded-xl h-10 px-6 text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-xs active:scale-[0.98] cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting
                      ? "Menyimpan..."
                      : isEditing
                        ? "Simpan Perubahan"
                        : "Buat Tugas"}
                  </Button>
                </div>
              </DialogFooter>
            </form>
          </DialogBody>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl border border-border/80 p-0 overflow-hidden bg-card text-card-foreground shadow-2xl">
          <AlertDialogHeader className="px-6 py-5 border-b border-border/50 bg-card">
            <AlertDialogTitle className="text-xl font-bold text-foreground">Hapus Tugas</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground text-sm mt-1">
              {isFromSheet
                ? `Tugas "${task?.title}" dihapus dari Nabatu dan tidak diimpor lagi. Barisnya di Google Sheets tidak berubah.`
                : `Apakah Anda yakin ingin menghapus tugas "${task?.title}"? Tindakan ini tidak dapat dibatalkan.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="px-6 py-4 bg-muted/20 flex gap-2">
            <AlertDialogCancel
              disabled={isDeleting}
              className="rounded-xl border-border text-foreground hover:bg-muted"
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={e => {
                e.preventDefault(); // tahan dialog tetap terbuka sampai proses hapus selesai
                handleDelete();
              }}
              className="rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-medium border-0 cursor-pointer"
            >
              {isDeleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

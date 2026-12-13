import { File, FileText, Image, Paperclip, Save, X, Edit2, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Card } from "../ui/card";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { useTripContext, Attachment } from "../../contexts/trip-context";
import { toast } from "sonner";

const MAX_ATTACHMENT_BYTES = 512 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function NotesView({ onOpenBudget }: { onOpenBudget?: () => void }) {
  const { tripData, updateNotes, updateAttachments } = useTripContext();
  const [attachedFiles, setAttachedFiles] = useState<Attachment[]>(tripData.attachments || []);
  const [notesText, setNotesText] = useState(tripData.notes || "");
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [editingFileName, setEditingFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNotesText(tripData.notes || "");
    setAttachedFiles(tripData.attachments || []);
  }, [tripData.id, tripData.notes, tripData.attachments]);

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
  const budgetPercentage =
    tripData.budget.total > 0 ? Math.min((tripData.budget.spent / tripData.budget.total) * 100, 100) : 0;

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const newFiles: Attachment[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        toast.error(`"${file.name}" exceeds 512 KB limit for offline/local persistence.`);
        continue;
      }
      const dataUrl = await readFileAsDataUrl(file);
      newFiles.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        url: dataUrl,
      });
    }

    if (newFiles.length > 0) {
      const updated = [...attachedFiles, ...newFiles];
      setAttachedFiles(updated);
      updateAttachments(updated);
      toast.success(`Added ${newFiles.length} attachment(s)!`);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (id: string) => {
    const updated = attachedFiles.filter((f) => f.id !== id);
    setAttachedFiles(updated);
    updateAttachments(updated);
    toast.success("Attachment removed");
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) return <Image className="w-5 h-5 text-blue-600" />;
    if (type === "application/pdf") return <File className="w-5 h-5 text-red-600" />;
    return <FileText className="w-5 h-5 text-gray-600" />;
  };

  const handleSaveNotes = () => {
    updateNotes(notesText);
    toast.success("Notes saved successfully!");
  };

  const handleSaveFileName = (id: string) => {
    const trimmed = editingFileName.trim();
    if (!trimmed) {
      setEditingFileId(null);
      return;
    }
    const updated = attachedFiles.map((f) => (f.id === id ? { ...f, name: trimmed } : f));
    setAttachedFiles(updated);
    updateAttachments(updated);
    setEditingFileId(null);
    setEditingFileName("");
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Notes &amp; Attachments</h1>
        <p className="text-gray-600">Keep track of important details, documents, and reminders for your trip</p>
      </div>

      <Card className="p-6 mb-6 rounded-2xl border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Attachments</h3>
            <p className="text-xs text-gray-400">Up to 512 KB per file (persisted offline &amp; synced)</p>
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl text-sm font-medium shadow-md"
          >
            <Paperclip className="w-4 h-4" /> Add file
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx,.txt"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {attachedFiles.length === 0 ? (
          <div className="py-12 px-4 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200 text-center">
            <Paperclip className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500 mb-2">No attachments yet</p>
            <p className="text-xs text-gray-400">Upload PDFs, tickets, images, or travel documents</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {attachedFiles.map((file) => (
              <div key={file.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                <div className="flex-shrink-0">{getFileIcon(file.type)}</div>
                <div className="flex-1 min-w-0">
                  {editingFileId === file.id ? (
                    <Input
                      value={editingFileName}
                      onChange={(e) => setEditingFileName(e.target.value)}
                      className="text-sm h-8"
                      onKeyDown={(e) => e.key === "Enter" && handleSaveFileName(file.id)}
                      autoFocus
                    />
                  ) : file.url ? (
                    <a
                      href={file.url}
                      download={file.name}
                      className="text-sm font-medium text-teal-700 hover:underline truncate block"
                    >
                      {file.name}
                    </a>
                  ) : (
                    <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                  )}
                  <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                </div>
                {editingFileId === file.id ? (
                  <button onClick={() => handleSaveFileName(file.id)} className="p-1 hover:bg-gray-200 rounded-lg">
                    <Check className="w-4 h-4 text-green-600" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setEditingFileId(file.id);
                      setEditingFileName(file.name);
                    }}
                    className="p-1 hover:bg-gray-200 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4 text-gray-500" />
                  </button>
                )}
                <button onClick={() => removeFile(file.id)} className="p-1 hover:bg-gray-200 rounded-lg">
                  <X className="w-4 h-4 text-gray-500" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6 rounded-2xl border-gray-200 bg-white shadow-sm">
          <label className="block text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">
            Trip Notes
          </label>
          <Textarea
            value={notesText}
            onChange={(e) => setNotesText(e.target.value)}
            placeholder="Add tips, reminders, or important information about your trip..."
            className="min-h-[340px] resize-none rounded-xl border-gray-200 focus:border-teal-500 text-gray-700"
          />
          <Button
            onClick={handleSaveNotes}
            className="mt-4 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl"
          >
            <Save className="w-4 h-4 mr-2" /> Save Notes
          </Button>
        </Card>

        <Card className="p-6 rounded-2xl border-gray-200 bg-gradient-to-br from-teal-50 to-emerald-50 shadow-sm h-fit">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wide">Budget Summary</h3>
          <div className="mb-6">
            <p className="text-sm text-gray-600 mb-1">Total Budget</p>
            <p className="text-3xl font-bold text-gray-900">{formatCurrency(tripData.budget.total)}</p>
          </div>
          <div className="space-y-3 mb-6">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Spent</span>
              <span className="font-semibold text-gray-900">{formatCurrency(tripData.budget.spent)}</span>
            </div>
            <div className="w-full bg-white rounded-full h-2">
              <div
                className="bg-gradient-to-r from-teal-500 to-emerald-500 h-2 rounded-full"
                style={{ width: `${budgetPercentage}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Remaining</span>
              <span className="font-semibold text-teal-600">
                {formatCurrency(tripData.budget.total - tripData.budget.spent)}
              </span>
            </div>
          </div>
          <button
            onClick={() => onOpenBudget?.()}
            className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl text-sm font-medium shadow-md"
          >
            View details
          </button>
        </Card>
      </div>
    </div>
  );
}

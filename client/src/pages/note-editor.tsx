import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Sparkles, FileText, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useNotifications } from "@/contexts/NotificationContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { DocumentPreview } from "@/components/document-preview";
import type { InsertDocument, Settings } from "@shared/schema";

export default function NoteEditor() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  const [companyName, setCompanyName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [originalNote, setOriginalNote] = useState("");
  const [refinedNote, setRefinedNote] = useState("");
  const [isRefining, setIsRefining] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [docType, setDocType] = useState("");
  const [highlightField, setHighlightField] = useState<string | null>(null);

  const documentNameRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const docTypeRef = useRef<HTMLButtonElement>(null);

  const { data: settings } = useQuery<Settings>({
    queryKey: ["/api/settings"],
  });

  const focusField = (fieldType: 'documentName' | 'content' | 'docType') => {
    let ref;
    if (fieldType === 'documentName') ref = documentNameRef;
    else if (fieldType === 'content') ref = contentRef;
    else if (fieldType === 'docType') ref = docTypeRef;

    if (ref?.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        ref.current?.focus();
      }, 300);
      setHighlightField(fieldType);
      setTimeout(() => {
        setHighlightField(null);
      }, 2000);
    }
  };

  const saveDocumentMutation = useMutation({
    mutationFn: async (data: InsertDocument) => {
      const response = await apiRequest("POST", "/api/documents", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      addNotification("Document Generated", `Your ${docType.toUpperCase()} document has been created successfully`);
      toast({
        title: "Success",
        description: "Document saved successfully!",
      });
      setShowPreview(false);
      setCompanyName("");
      setProjectName("");
      setOriginalNote("");
      setRefinedNote("");
      setDocType("");
      setLocation("/files");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save document. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleRefine = async () => {
    setIsRefining(true);
    console.log("Refining with AI:", originalNote);
    
    setTimeout(() => {
      setRefinedNote(`REFINED VERSION:\n\n${originalNote}\n\nAdditional Context:\n- Clear objectives defined\n- Stakeholder requirements documented\n- Success criteria established\n- Timeline considerations included`);
      addNotification("AI Refinement Complete", "Your notes have been refined successfully");
      setIsRefining(false);
    }, 2000);
  };

  const handleGenerateDocument = () => {
    if (!projectName.trim()) {
      focusField('documentName');
      toast({
        title: "Document Name Required",
        description: "Please enter a document name to continue",
        variant: "destructive",
      });
      return;
    }

    if (!originalNote && !refinedNote) {
      focusField('content');
      toast({
        title: "Content Required",
        description: "Please write your note before generating document",
        variant: "destructive",
      });
      return;
    }

    if (!docType) {
      focusField('docType');
      toast({
        title: "Document Type Required",
        description: "Please select a document type",
        variant: "destructive",
      });
      return;
    }

    console.log("Generating document:", { type: docType, content: refinedNote || originalNote });
    setShowPreview(true);
  };

  const handleConfirmGenerate = async () => {
    const content = refinedNote || originalNote;
    const getDocTypeName = (type: string) => {
      switch (type) {
        case "brd":
          return "Business Requirement Document";
        case "srs":
          return "Software Requirement Specification";
        case "sdd":
          return "System Design Document";
        case "po":
          return "Purchase Order";
        default:
          return "Document";
      }
    };
    const docTypeName = getDocTypeName(docType);
    const timestamp = new Date().toISOString().split('T')[0];
    
    const documentName = projectName.trim() || `${docTypeName} - ${timestamp}`;
    
    await saveDocumentMutation.mutateAsync({
      name: documentName,
      type: docType,
      content,
      originalNote,
      refinedNote: refinedNote || null,
      companyName: companyName || null,
      projectName: projectName || null,
    });
  };

  return (
    <div className="p-8 space-y-8 bg-gradient-to-br from-primary/5 via-background to-accent/5 min-h-full">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Note Editor
        </h1>
        <p className="text-muted-foreground mt-2">
          Write your requirements and refine them with AI before generating documents
        </p>
      </div>

      <Card className="shadow-lg border-2">
        <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent">
          <CardTitle className="text-xl">Document Information</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="company-name">Company Name</Label>
              <Input
                id="company-name"
                placeholder="Enter company name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                data-testid="input-company-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-name">Document Name</Label>
              <Input
                ref={documentNameRef}
                id="project-name"
                placeholder="Enter document name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className={highlightField === 'documentName' ? 'ring-2 ring-destructive animate-pulse' : ''}
                data-testid="input-project-name"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-lg border-2">
          <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent">
            <CardTitle className="text-xl">Your Note</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              ref={contentRef}
              placeholder="Start writing your business requirements here...&#10;&#10;Example:&#10;- Project objective&#10;- Key stakeholders&#10;- Main features required&#10;- Timeline and budget constraints"
              className={`min-h-[250px] resize-none ${highlightField === 'content' ? 'ring-2 ring-destructive animate-pulse' : ''}`}
              value={originalNote}
              onChange={(e) => setOriginalNote(e.target.value)}
              data-testid="textarea-original-note"
            />
            <Button
              onClick={handleRefine}
              disabled={!originalNote || isRefining}
              className="w-full gap-2 shadow-lg bg-gradient-to-r from-accent to-primary hover:shadow-xl transition-all"
              data-testid="button-refine-ai"
            >
              <Sparkles className="w-4 h-4" />
              {isRefining ? "Refining..." : "Refine with AI"}
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-lg border-2">
          <CardHeader className="bg-gradient-to-r from-accent/10 to-transparent">
            <CardTitle className="text-xl">Refined Note</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="AI-refined version will appear here..."
              className="min-h-[250px] resize-none"
              value={refinedNote}
              onChange={(e) => setRefinedNote(e.target.value)}
              data-testid="textarea-refined-note"
            />
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Document Type</Label>
                <Select value={docType} onValueChange={setDocType}>
                  <SelectTrigger 
                    ref={docTypeRef}
                    className={highlightField === 'docType' ? 'ring-2 ring-destructive animate-pulse' : ''}
                    data-testid="select-document-type"
                  >
                    <SelectValue placeholder="Select format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="brd">Business Requirement Document (BRD)</SelectItem>
                    <SelectItem value="srs">Software Requirement Specification (SRS)</SelectItem>
                    <SelectItem value="sdd">System Design Document (SDD)</SelectItem>
                    <SelectItem value="po">Purchase Order (PO)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleGenerateDocument}
                className="w-full gap-2 shadow-lg bg-gradient-to-r from-primary to-accent hover:shadow-xl transition-all"
                data-testid="button-generate-document"
              >
                <FileText className="w-4 h-4" />
                Generate Document
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Document Preview
            </DialogTitle>
            <DialogDescription>
              Review your document before saving
            </DialogDescription>
          </DialogHeader>
          <DocumentPreview
            docType={docType}
            content={refinedNote || originalNote}
            companyName={companyName}
            projectName={projectName}
            generatedAt={new Date()}
            settings={settings}
          />
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowPreview(false)} 
              disabled={saveDocumentMutation.isPending}
              data-testid="button-cancel-preview"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleConfirmGenerate} 
              disabled={saveDocumentMutation.isPending}
              data-testid="button-confirm-save"
            >
              {saveDocumentMutation.isPending ? "Saving..." : "Confirm & Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

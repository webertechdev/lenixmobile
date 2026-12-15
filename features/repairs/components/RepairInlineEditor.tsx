"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { OTHER_SOLUTION, SOLUTION_OPTIONS } from "@/features/repairs/constants";

type Props = {
  repairId: number;
  canEdit: boolean;
  solution: string | null;
  comments: string | null;
  warrantyStatus: string;
  paid: boolean;
  paymentConfirmation: string | null;
  customerType: string | null;
  givenOut: boolean;
};

export function RepairInlineEditor({ repairId, canEdit, solution, comments, warrantyStatus, paid, paymentConfirmation, customerType, givenOut }: Props) {
  const router = useRouter();
  const existingSolution = solution || "";
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    solution: SOLUTION_OPTIONS.includes(existingSolution as any) ? existingSolution : existingSolution ? OTHER_SOLUTION : "",
    solutionOther: SOLUTION_OPTIONS.includes(existingSolution as any) ? "" : existingSolution,
    comments: comments || "",
    paid: Boolean(paid),
    paymentConfirmation: paymentConfirmation || "",
    customerType: customerType || "unmarked",
    givenOut: Boolean(givenOut),
  });

  if (!canEdit) return null;

  const save = async () => {
    const finalSolution = form.solution === OTHER_SOLUTION ? form.solutionOther.trim() : form.solution;
    if (form.solution === OTHER_SOLUTION && !finalSolution) {
      toast.error("Specify the solution before saving");
      return;
    }
    if (warrantyStatus === "out_of_warranty" && form.paid && !form.paymentConfirmation.trim()) {
      toast.error("Enter the payment confirmation message before saving");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/repairs/${repairId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          solution: finalSolution || null,
          remarks: form.comments.trim() || null,
          paid: warrantyStatus === "out_of_warranty" ? form.paid : false,
          paymentConfirmation: warrantyStatus === "out_of_warranty" && form.paid ? form.paymentConfirmation.trim() : null,
          customerType: form.customerType === "unmarked" ? null : form.customerType,
          givenOut: form.givenOut,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update repair");
      toast.success("Repair details updated");
      setOpen(false);
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || "Unable to update repair");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Pencil className="mr-2 h-4 w-4" />Edit details here</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Edit repair details</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="space-y-2">
            <Label>Solution</Label>
            <Select value={form.solution || "unselected"} onValueChange={(value) => setForm({ ...form, solution: value === "unselected" ? "" : value })}>
              <SelectTrigger><SelectValue placeholder="Select solution" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unselected">Select solution</SelectItem>
                {SOLUTION_OPTIONS.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                <SelectItem value={OTHER_SOLUTION}>{OTHER_SOLUTION}</SelectItem>
              </SelectContent>
            </Select>
            {form.solution === OTHER_SOLUTION && <Input value={form.solutionOther} onChange={(e) => setForm({ ...form, solutionOther: e.target.value })} placeholder="Specify the solution" />}
          </div>
          <div className="space-y-2"><Label>Comments</Label><Textarea value={form.comments} onChange={(e) => setForm({ ...form, comments: e.target.value })} rows={3} placeholder="Add repair comments" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Customer Type</Label><Select value={form.customerType} onValueChange={(value) => setForm({ ...form, customerType: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="unmarked">Not marked</SelectItem><SelectItem value="walk_in">Walk-in</SelectItem><SelectItem value="parcel">Parcel</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label>Given Out</Label><Select value={form.givenOut ? "yes" : "no"} onValueChange={(value) => setForm({ ...form, givenOut: value === "yes" })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="no">No</SelectItem><SelectItem value="yes">Yes</SelectItem></SelectContent></Select></div>
          </div>
          {warrantyStatus === "out_of_warranty" && <>
            <div className="space-y-2"><Label>Paid?</Label><Select value={form.paid ? "yes" : "no"} onValueChange={(value) => setForm({ ...form, paid: value === "yes", paymentConfirmation: value === "yes" ? form.paymentConfirmation : "" })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="no">No</SelectItem><SelectItem value="yes">Yes</SelectItem></SelectContent></Select></div>
            {form.paid && <div className="space-y-2"><Label>Payment Confirmation Message *</Label><Textarea value={form.paymentConfirmation} onChange={(e) => setForm({ ...form, paymentConfirmation: e.target.value })} rows={2} placeholder="Paste confirmation message or reference" /></div>}
          </>}
        </div>
        <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save changes</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

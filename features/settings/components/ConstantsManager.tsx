"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Constant = { id: number; category: string; value: string; metadata?: { region?: string } | null };
const categories = [
  ["city", "Cities"],
  ["fault_type", "Fault Types"],
  ["aftersales_handler", "Aftersales Handlers"],
  ["complaint", "Complaint Categories"],
  ["other_repair_issue", "Other Repair Issues"],
  ["solution", "Solutions"],
] as const;

export function ConstantsManager() {
  const [items, setItems] = useState<Constant[]>([]);
  const [category, setCategory] = useState("city");
  const [value, setValue] = useState("");
  const [region, setRegion] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/settings/constants");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load constants");
      setItems(data);
    } catch (error: any) { toast.error(error.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const grouped = useMemo(() => items.filter((item) => item.category === category), [items, category]);

  const add = async () => {
    if (!value.trim() || (category === "city" && !region.trim())) {
      toast.error(category === "city" ? "Enter a city and its S.C. region" : "Enter a value");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/settings/constants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category, value, region }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to add constant");
      setItems((current) => [...current, data].sort((a, b) => a.value.localeCompare(b.value)));
      setValue(""); setRegion(""); toast.success("Constant added");
    } catch (error: any) { toast.error(error.message); } finally { setSaving(false); }
  };

  const remove = async (id: number) => {
    if (!window.confirm("Remove this constant from the dropdown? Existing repairs will not be changed.")) return;
    const response = await fetch(`/api/settings/constants?id=${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { toast.error(data.error || "Unable to delete constant"); return; }
    setItems((current) => current.filter((item) => item.id !== id)); toast.success("Constant removed");
  };

  return <Card>
    <CardHeader><CardTitle>Repair Dropdown Constants</CardTitle><CardDescription>Administrators can maintain the choices used during repair intake. City entries include the automatic S.C. region.</CardDescription></CardHeader>
    <CardContent className="space-y-5">
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_auto] items-end">
        <div className="space-y-2"><Label>Constant group</Label><Select value={category} onValueChange={(next) => { setCategory(next); setValue(""); setRegion(""); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{categories.map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label>{category === "city" ? "City" : "Value"}</Label><Input value={value} onChange={(event) => setValue(event.target.value)} placeholder={category === "city" ? "e.g. NAIROBI" : "Add a dropdown option"} /></div>
        <div className="space-y-2"><Label>Region {category === "city" ? "(required)" : "(only for city)"}</Label><Input value={region} onChange={(event) => setRegion(event.target.value)} disabled={category !== "city"} placeholder="e.g. NAIROBI S.C" /></div>
        <Button onClick={add} disabled={saving}><Plus className="mr-2 h-4 w-4" />Add</Button>
      </div>
      {loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading constants...</div> : <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{grouped.map((item) => <div key={item.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"><div><span>{item.value}</span>{item.metadata?.region && <span className="ml-2 text-muted-foreground">→ {item.metadata.region}</span>}</div><Button variant="ghost" size="icon" onClick={() => remove(item.id)} aria-label={`Remove ${item.value}`}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>)}</div>}
    </CardContent>
  </Card>;
}

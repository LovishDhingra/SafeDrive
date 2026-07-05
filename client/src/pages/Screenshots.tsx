import { Layout } from "@/components/Layout";
import { useScreenshots } from "@/hooks/use-detections";
import { format } from "date-fns";
import { Camera, Clock, ImageOff } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Screenshots() {
  const { data: screenshots, isLoading } = useScreenshots();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selected = screenshots?.find((s) => s.id === selectedId) ?? null;

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">
            Screenshots
          </h1>
          <p className="text-muted-foreground">
            Randomly captured audit snapshots from active monitoring sessions.
            Automatically deleted after 72 hours.
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="aspect-video bg-card/50 animate-pulse rounded-lg border border-white/5"
              />
            ))}
          </div>
        ) : !screenshots?.length ? (
          <div className="rounded-xl border border-white/10 bg-card/30 backdrop-blur p-16 flex flex-col items-center justify-center text-center gap-3">
            <ImageOff className="w-10 h-10 text-muted-foreground" />
            <p className="text-muted-foreground">
              No screenshots captured in the last 72 hours.
            </p>
            <p className="text-xs text-muted-foreground">
              Start Live Monitor to begin randomly capturing audit snapshots.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {screenshots.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedId(s.id)}
                data-testid={`card-screenshot-${s.id}`}
                className="group relative aspect-video rounded-lg overflow-hidden border border-white/10 bg-black/40 hover:border-primary/50 transition-colors text-left"
              >
                <img
                  src={s.image}
                  alt={`Screenshot ${s.id}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                  <div className="flex items-center gap-1.5 text-xs text-white font-mono">
                    <Clock className="w-3 h-3" />
                    {format(new Date(s.timestamp), "MMM dd, HH:mm:ss")}
                  </div>
                </div>
                <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/60 backdrop-blur px-2 py-0.5 rounded-full text-[10px] font-mono text-white/80">
                  <Camera className="w-3 h-3" />#{s.id}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <Dialog open={selectedId !== null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-w-3xl bg-card border-white/10">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              Screenshot #{selected?.id.toString().padStart(6, "0")}
              {selected && (
                <span className="text-muted-foreground font-normal ml-2">
                  {format(new Date(selected.timestamp), "MMM dd, yyyy HH:mm:ss")}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <img
              src={selected.image}
              alt={`Screenshot ${selected.id}`}
              className="w-full rounded-lg border border-white/10"
            />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

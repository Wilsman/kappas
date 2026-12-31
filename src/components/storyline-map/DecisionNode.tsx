import { Handle, Position } from "@xyflow/react";
import { memo } from "react";
import { cn } from "@/lib/utils";

export interface DecisionNodeData {
  label: string;
  description?: string;
  isIrreversible?: boolean;
  isUndetermined?: boolean;
  isCompleted?: boolean;
  isCurrentStep?: boolean;
}

function DecisionNode({ data }: { data: DecisionNodeData }) {
  return (
    <div
      className={cn(
        "w-[220px] rounded-lg border-2 p-3 shadow-lg",
        data.isUndetermined
          ? "border-purple-500/60 border-dashed bg-purple-500/10"
          : "border-yellow-500 bg-yellow-500/10",
        data.isIrreversible && !data.isUndetermined && "border-dashed",
        data.isCompleted && "border-solid border-green-500 bg-green-500/10",
        data.isCurrentStep &&
          "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/50"
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className={cn(
          data.isUndetermined ? "!bg-purple-500" : "!bg-yellow-500"
        )}
      />
      <div className="space-y-1.5 text-center">
        <div className="text-lg text-yellow-500">⟨⟩</div>
        <span className="font-semibold text-sm text-yellow-600 dark:text-yellow-400">
          {data.isCompleted && <span className="text-green-500">✓ </span>}
          {data.label}
        </span>
        {data.description && (
          <p className="text-xs text-muted-foreground">{data.description}</p>
        )}
        {data.isIrreversible && (
          <span className="inline-block rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-medium text-red-500">
            Irreversible
          </span>
        )}
        {data.isUndetermined && (
          <span className="inline-block rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-400">
            ⚠ Unconfirmed
          </span>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className={cn(
          data.isUndetermined ? "!bg-purple-500" : "!bg-yellow-500"
        )}
      />
    </div>
  );
}

export default memo(DecisionNode);

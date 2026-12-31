import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  BackgroundVariant,
  MarkerType,
  Panel,
  useReactFlow,
  getNodesBounds,
} from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { toPng } from "html-to-image";

import StoryNode from "./StoryNode";
import CraftNode from "./CraftNode";
import DecisionNode from "./DecisionNode";
import EndingNode from "./EndingNode";
import AchievementNode from "./AchievementNode";
import UnknownZone from "./UnknownZone";
import { RoutePanel } from "./RoutePanel";
import { endingInfos } from "./endingData";
import type { RouteOption } from "./routeComparison";
import {
  STORYLINE_NODE_WIDTH,
  getNextStepId,
  getRoute,
  getRouteSideNotes,
  initialEdges,
  initialNodes,
  type CaseChoice,
} from "./storylineMapData";
import {
  loadStorylineRoute,
  saveStorylineRoute,
} from "./storylineRouteStorage";
import { Copy, Download, Maximize } from "lucide-react";
import { Button } from "@/components/ui/button";

const nodeTypes = {
  story: StoryNode,
  craft: CraftNode,
  decision: DecisionNode,
  ending: EndingNode,
  achievement: AchievementNode,
  zone: UnknownZone,
};

interface StorylineMapViewProps {
  completedNodes: Set<string>;
  onToggleNode: (id: string) => void;
  routeOptions?: RouteOption[];
  onBack?: () => void;
  onNavigateToEnding?: (endingId: string) => void;
  onCompareEndings?: () => void;
}

// Image export settings
const EXPORT_SCALE = 2; // 2x for high quality
const EXPORT_PADDING = 100; // Padding around nodes

function DownloadButton() {
  const { getNodes } = useReactFlow();
  const [isExporting, setIsExporting] = useState(false);

  const onClick = async () => {
    setIsExporting(true);
    try {
      // Get the viewport element
      const viewportEl = document.querySelector(
        ".react-flow__viewport"
      ) as HTMLElement;
      if (!viewportEl) return;

      // Calculate bounds of all nodes with padding
      const nodesBounds = getNodesBounds(getNodes());
      const imageWidth =
        (nodesBounds.width + EXPORT_PADDING * 2) * EXPORT_SCALE;
      const imageHeight =
        (nodesBounds.height + EXPORT_PADDING * 2) * EXPORT_SCALE;

      // Calculate transform to fit all nodes
      const translateX = (-nodesBounds.x + EXPORT_PADDING) * EXPORT_SCALE;
      const translateY = (-nodesBounds.y + EXPORT_PADDING) * EXPORT_SCALE;

      const dataUrl = await toPng(viewportEl, {
        backgroundColor: "#0a0a0a",
        width: imageWidth,
        height: imageHeight,
        pixelRatio: 1, // We're already scaling via transform
        style: {
          width: `${imageWidth}px`,
          height: `${imageHeight}px`,
          transform: `translate(${translateX}px, ${translateY}px) scale(${EXPORT_SCALE})`,
        },
      });

      // Download the image
      const link = document.createElement("a");
      link.download = `tarkov-storyline-map-${
        new Date().toISOString().split("T")[0]
      }.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to export image:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={isExporting}
      className="gap-2"
    >
      <Download className="h-4 w-4" />
      {isExporting ? "Exporting..." : "Export PNG"}
    </Button>
  );
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return false;
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function formatNodePositionsForPaste(nodes: Node[]): string {
  const positions = nodes.map((n) => ({
    id: n.id,
    x: Math.round(n.position.x),
    y: Math.round(n.position.y),
  }));

  const lines = positions.map((p) => `  "${p.id}": { x: ${p.x}, y: ${p.y} },`);

  return [
    "export const storylineNodePositions = {",
    ...lines,
    "} as const;",
    "",
  ].join("\n");
}

// Zoom that keeps card text comfortable to read
const READING_ZOOM = 0.9;
const OPENING_ZOOM = 0.75;
const DEFAULT_ROUTE_COLOR = "#3b82f6";

function getAnimationDuration(): number {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ? 0
    : 500;
}

export function StorylineMapView({
  completedNodes,
  onToggleNode,
  routeOptions = [],
  onBack,
  onNavigateToEnding,
  onCompareEndings,
}: StorylineMapViewProps): JSX.Element {
  const { fitView, getInternalNode, getZoom, setCenter, setViewport } =
    useReactFlow();
  const canvasRef = useRef<HTMLDivElement>(null);
  const [savedRoute, setSavedRoute] = useState(loadStorylineRoute);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
  const [nodesLocked, setNodesLocked] = useState(true);
  const [didCopyPositions, setDidCopyPositions] = useState(false);
  const [nodes, , onNodesChange] = useNodesState(initialNodes);

  useEffect(() => saveStorylineRoute(savedRoute), [savedRoute]);

  const { targetId } = savedRoute;
  const caseChoice: CaseChoice =
    savedRoute.caseChoice ??
    (completedNodes.has("give-prapor-0") ? "give" : "keep");

  const route = useMemo(
    () => (targetId ? getRoute(targetId, caseChoice) : null),
    [targetId, caseChoice]
  );
  const nextStepId = useMemo(
    () => (route ? getNextStepId(route, completedNodes) : null),
    [route, completedNodes]
  );
  const { routeNodeIds, routeEdgeIds } = useMemo(() => {
    const ids = route?.nodes.map((node) => node.id) ?? [];
    const sideIds = new Set(
      route ? getRouteSideNotes(route).map((node) => node.id) : []
    );
    const nodeIds = new Set([...ids, ...sideIds]);
    const steps = new Set(ids.slice(1).map((id, i) => `${ids[i]}>${id}`));

    return {
      routeNodeIds: nodeIds,
      routeEdgeIds: new Set(
        initialEdges
          .filter(
            ({ source, target }) =>
              steps.has(`${source}>${target}`) ||
              (nodeIds.has(source) && sideIds.has(target))
          )
          .map((edge) => edge.id)
      ),
    };
  }, [route]);
  const routeColor =
    endingInfos.find((ending) => ending.endingNodeIds.includes(targetId ?? ""))
      ?.color ?? DEFAULT_ROUTE_COLOR;

  const displayNodes = useMemo(
    () =>
      nodes.map((node) => ({
        ...node,
        className:
          route && !routeNodeIds.has(node.id)
            ? "opacity-15 transition-opacity"
            : "transition-opacity",
        style:
          node.id === focusedNodeId
            ? { outline: `3px solid ${routeColor}`, outlineOffset: 4 }
            : undefined,
        data: {
          ...node.data,
          isCompleted: completedNodes.has(node.id),
          isCurrentStep: node.id === nextStepId,
          isSelected: node.id === targetId,
        },
      })),
    [
      nodes,
      route,
      routeNodeIds,
      routeColor,
      completedNodes,
      nextStepId,
      targetId,
      focusedNodeId,
    ]
  );

  const displayEdges = useMemo<Edge[]>(
    () =>
      initialEdges.map((edge) => {
        const isOnRoute = routeEdgeIds.has(edge.id);
        const isSideEdge = Boolean(edge.style?.strokeDasharray);
        const color =
          isOnRoute && !isSideEdge ? routeColor : edge.style?.stroke;

        return {
          ...edge,
          type: "smoothstep",
          // A one-choice shortcut runs behind the card it skips
          hidden: Boolean(edge.data?.caseChoice) && !isOnRoute,
          animated: isOnRoute && edge.target === nextStepId,
          zIndex: isOnRoute ? 1 : 0,
          // Arrowheads scale with the line, so thick lines get a smaller one
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color,
            width: isOnRoute && !isSideEdge ? 9 : 14,
            height: isOnRoute && !isSideEdge ? 9 : 14,
          },
          style: {
            ...edge.style,
            stroke: color,
            strokeWidth: isOnRoute && !isSideEdge ? 4 : 2,
            opacity: route && !isOnRoute ? 0.12 : 1,
          },
        };
      }),
    [route, routeEdgeIds, routeColor, nextStepId]
  );

  const focusNode = useCallback(
    (nodeId: string, duration = getAnimationDuration()) => {
      const node = getInternalNode(nodeId);
      if (!node) return;
      setFocusedNodeId(nodeId);
      setCenter(
        node.position.x + STORYLINE_NODE_WIDTH / 2,
        node.position.y + (node.measured.height ?? 100) / 2,
        { zoom: Math.max(getZoom(), READING_ZOOM), duration }
      );
    },
    [getInternalNode, getZoom, setCenter]
  );

  const showWholeMap = useCallback(() => {
    void fitView({ padding: 0.03, duration: getAnimationDuration() });
  }, [fitView]);

  // Open on the next step of the saved route, or at the start of the story.
  // Fitting the whole map would make the text too small to read.
  const handleInit = useCallback(() => {
    if (route) {
      focusNode(nextStepId ?? route.nodes[0].id, 0);
      return;
    }
    const width = canvasRef.current?.clientWidth ?? 0;
    const start = initialNodes[0].position.x + STORYLINE_NODE_WIDTH / 2;
    void setViewport({
      x: width / 2 - start * OPENING_ZOOM,
      y: 32,
      zoom: OPENING_ZOOM,
    });
  }, [focusNode, nextStepId, route, setViewport]);

  const handleSelectTarget = useCallback(
    (nodeId: string | null, choice?: CaseChoice) => {
      setSavedRoute((previous) => ({
        targetId: nodeId,
        caseChoice: choice ?? previous.caseChoice,
      }));
      const nextRoute = nodeId ? getRoute(nodeId, choice ?? caseChoice) : null;
      if (!nextRoute) {
        setFocusedNodeId(null);
        return;
      }
      focusNode(
        getNextStepId(nextRoute, completedNodes) ?? nextRoute.nodes[0].id
      );
    },
    [caseChoice, completedNodes, focusNode]
  );

  // Clicking a card on the current route points it out in the checklist.
  // Clicking any other card shows the route to that card.
  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      setFocusedNodeId(node.id);
      if (!routeNodeIds.has(node.id)) {
        setSavedRoute((previous) => ({ ...previous, targetId: node.id }));
      }
    },
    [routeNodeIds]
  );

  const onNodeDoubleClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (!node.data.isContingency) onToggleNode(node.id);
    },
    [onToggleNode]
  );

  const handleExportPositions = useCallback(async () => {
    const text = formatNodePositionsForPaste(nodes);
    const didCopy = await copyTextToClipboard(text);
    if (!didCopy) {
      console.log(text);
      return;
    }
    setDidCopyPositions(true);
    setTimeout(() => setDidCopyPositions(false), 1500);
  }, [nodes]);

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden md:flex-row">
      <RoutePanel
        route={route}
        targetId={targetId}
        caseChoice={caseChoice}
        nextStepId={nextStepId}
        focusedNodeId={focusedNodeId}
        completedNodes={completedNodes}
        routeOptions={routeOptions}
        onSelectTarget={handleSelectTarget}
        onSelectCaseChoice={(choice) =>
          setSavedRoute((previous) => ({ ...previous, caseChoice: choice }))
        }
        onFocusNode={focusNode}
        onToggleNode={onToggleNode}
        onBack={onBack}
        onCompareEndings={onCompareEndings}
        onOpenEnding={onNavigateToEnding}
        footer={
          <div className="flex flex-wrap gap-2">
            <DownloadButton />
            {!nodesLocked && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportPositions}
                className="gap-2"
              >
                <Copy className="h-4 w-4" />
                {didCopyPositions ? "Copied!" : "Export positions"}
              </Button>
            )}
          </div>
        }
      />
      <div ref={canvasRef} className="relative min-h-0 min-w-0 flex-1">
        <ReactFlow
          nodes={displayNodes}
          edges={displayEdges}
          onNodesChange={onNodesChange}
          onNodeClick={onNodeClick}
          onNodeDoubleClick={onNodeDoubleClick}
          onInit={handleInit}
          nodeTypes={nodeTypes}
          panOnScroll
          selectionOnDrag={!nodesLocked}
          panOnDrag
          zoomOnDoubleClick={false}
          minZoom={0.1}
          maxZoom={2}
          nodesDraggable={!nodesLocked}
          nodesConnectable={false}
          elementsSelectable={!nodesLocked}
          className="bg-background"
        >
          <Controls
            className="!bg-card !border-border !shadow-lg [&>button]:!bg-card [&>button]:!border-border [&>button]:!text-foreground hover:[&>button]:!bg-muted"
            showFitView={false}
            showInteractive
            onInteractiveChange={(interactive) => setNodesLocked(!interactive)}
          />
          <MiniMap
            pannable
            zoomable
            className="!bg-card !border-border max-md:!hidden"
            nodeColor={(node) => {
              if (route && !routeNodeIds.has(node.id)) return "#2a2a2a";
              if (node.data.isCurrentStep) return "#f59e0b";
              if (node.data.isCompleted) return "#22c55e";
              if (route) return routeColor;
              if (node.type === "decision") return "#eab308";
              if (node.type === "ending") return "#ef4444";
              if (node.data.isTimeGate) return "#fb7185";
              if (node.data.isCraft) return "#22d3ee";
              return "#666";
            }}
            maskColor="rgba(0, 0, 0, 0.6)"
          />
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1}
            className="!bg-background"
            color="hsl(var(--muted-foreground) / 0.2)"
          />
          <Panel position="top-right" className="!m-3">
            <Button
              variant="outline"
              size="sm"
              onClick={showWholeMap}
              className="gap-2 bg-card shadow-lg"
            >
              <Maximize className="h-4 w-4" />
              Whole map
            </Button>
          </Panel>
          <Panel
            position="bottom-center"
            className="pointer-events-none !mb-4 max-lg:!hidden"
          >
            <p className="rounded-full border border-border/50 bg-card/80 px-4 py-2 text-xs text-muted-foreground shadow-lg">
              {nodesLocked
                ? "Scroll or drag to move • Ctrl+scroll to zoom • Double-click a card to mark it done"
                : "Cards unlocked • Drag to reposition"}
            </p>
          </Panel>
        </ReactFlow>
      </div>
    </div>
  );
}

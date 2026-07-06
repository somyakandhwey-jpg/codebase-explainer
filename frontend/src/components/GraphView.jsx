import React, { useEffect, useState, useRef } from "react";
import ReactFlow, { 
  MiniMap, 
  Controls, 
  Background, 
  useNodesState, 
  useEdgesState,
  useReactFlow,
  ReactFlowProvider
} from "reactflow";
import "reactflow/dist/style.css";

// Ad-hoc layout builder that structures nodes in levels based on call hierarchies
const layoutGraph = (nodes, edges) => {
  const adj = {};
  const inDegree = {};
  
  nodes.forEach(n => {
    adj[n.id] = [];
    inDegree[n.id] = 0;
  });

  edges.forEach(e => {
    if (adj[e.source]) adj[e.source].push(e.target);
    if (inDegree[e.target] !== undefined) inDegree[e.target]++;
  });

  const levels = {};
  const visited = new Set();
  
  // Find nodes with no dependencies to act as top row
  let queue = nodes.filter(n => inDegree[n.id] === 0).map(n => n.id);
  if (queue.length === 0 && nodes.length > 0) {
    queue = [nodes[0].id];
  }

  queue.forEach(id => {
    levels[id] = 0;
    visited.add(id);
  });

  let qIndex = 0;
  while (qIndex < queue.length) {
    const curr = queue[qIndex++];
    const currLevel = levels[curr] || 0;

    (adj[curr] || []).forEach(next => {
      if (!visited.has(next)) {
        visited.add(next);
        levels[next] = currLevel + 1;
        queue.push(next);
      } else {
        levels[next] = Math.max(levels[next] || 0, currLevel + 1);
      }
    });
  }

  // Set default level for cycles or isolated subgraphs
  nodes.forEach(n => {
    if (levels[n.id] === undefined) {
      levels[n.id] = 0;
    }
  });

  const levelGroups = {};
  nodes.forEach(n => {
    const lvl = levels[n.id];
    if (!levelGroups[lvl]) levelGroups[lvl] = [];
    levelGroups[lvl].push(n.id);
  });

  const layoutedNodes = [];
  const ySpacing = 160;
  const xSpacing = 220;

  Object.entries(levelGroups).forEach(([lvlStr, nodeIds]) => {
    const lvl = parseInt(lvlStr, 10);
    const totalInLevel = nodeIds.length;
    const levelWidth = (totalInLevel - 1) * xSpacing;
    const startX = -levelWidth / 2;

    nodeIds.forEach((id, index) => {
      const node = nodes.find(n => n.id === id);
      layoutedNodes.push({
        id: node.id,
        data: { label: node.label, file: node.file, line: node.line },
        position: {
          x: startX + index * xSpacing,
          y: lvl * ySpacing
        },
        type: "default"
      });
    });
  });

  return layoutedNodes;
};

const GraphCanvas = ({ 
  graphData, 
  analytics, 
  onNodeSelect, 
  selectedNodeId 
}) => {
  const { setCenter, fitView } = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    if (!graphData?.nodes) return;

    // Create set of dead code ids for O(1) checks
    const deadCodeIds = new Set((analytics?.dead_code || []).map(item => item.id));
    const complexityMap = analytics?.complexity_map || {};
    
    // Find maximum complexity for range mapping
    const complexities = Object.values(complexityMap);
    const maxComplexity = complexities.length > 0 ? Math.max(...complexities, 5) : 5;

    // Layout the raw nodes
    const positionedNodes = layoutGraph(graphData.nodes, graphData.edges);

    // Apply styles to nodes
    const styledNodes = positionedNodes.map(node => {
      const isDead = deadCodeIds.has(node.id);
      const complexity = complexityMap[node.id] || 1;
      const isSelected = node.id === selectedNodeId;

      let style = {};

      if (isDead) {
        // Muted gray style for dead code
        style = {
          background: "var(--bg-tertiary)",
          border: "1.5px dashed var(--text-muted)",
          color: "var(--text-muted)",
          opacity: 0.7,
        };
      } else {
        // Continuous green-to-red heatmap interpolation
        const pct = Math.min((complexity - 1) / (maxComplexity - 1 || 1), 1);
        const hue = (1 - pct) * 120; // 120 (Green) to 0 (Red)
        
        style = {
          background: `hsl(${hue}, 80%, 96%)`,
          border: `1.5px solid hsl(${hue}, 80%, 40%)`,
          color: `hsl(${hue}, 80%, 20%)`,
        };
      }

      if (isSelected) {
        style = {
          ...style,
          boxShadow: "0 0 0 3px var(--secondary), var(--shadow-lg)",
          transform: "scale(1.05)",
          fontWeight: "700"
        };
      }

      return {
        ...node,
        style,
        data: {
          ...node.data,
          complexity,
          isDead
        }
      };
    });

    const styledEdges = graphData.edges.map(edge => ({
      id: `${edge.source}-${edge.target}`,
      source: edge.source,
      target: edge.target,
      animated: !deadCodeIds.has(edge.source) && !deadCodeIds.has(edge.target),
      style: {
        stroke: deadCodeIds.has(edge.source) || deadCodeIds.has(edge.target) 
          ? "var(--border-color)" 
          : "var(--text-muted)"
      }
    }));

    setNodes(styledNodes);
    setEdges(styledEdges);

    // Fit views on initial load
    setTimeout(() => {
      fitView({ padding: 0.1 });
    }, 100);

  }, [graphData, analytics, selectedNodeId, setNodes, setEdges, fitView]);

  // Center/Pan to selectedNodeId when it changes via external triggers (e.g. search bar)
  useEffect(() => {
    if (!selectedNodeId) return;
    const targetNode = nodes.find(n => n.id === selectedNodeId);
    if (targetNode) {
      setCenter(targetNode.position.x + 60, targetNode.position.y + 20, {
        zoom: 1.1,
        duration: 800
      });
    }
  }, [selectedNodeId, nodes, setCenter]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={(_, node) => onNodeSelect(node.id)}
      fitView
      fitViewOptions={{ padding: 0.1 }}
    >
      <Background color="var(--border-color)" gap={16} size={1} />
      <Controls />
      <MiniMap 
        nodeColor={(node) => {
          if (node.data?.isDead) return "#94a3b8";
          const comp = node.data?.complexity || 1;
          const pct = Math.min((comp - 1) / 10, 1);
          return `hsl(${(1 - pct) * 120}, 70%, 50%)`;
        }}
        maskColor="rgba(15, 23, 42, 0.08)"
        style={{ backgroundColor: "var(--bg-secondary)", border: "1px solid var(--border-color)" }}
      />
    </ReactFlow>
  );
};

export const GraphView = (props) => {
  return (
    <div style={{ width: "100%", height: "100%", minHeight: "500px", position: "relative" }}>
      <ReactFlowProvider>
        <GraphCanvas {...props} />
      </ReactFlowProvider>
    </div>
  );
};
export default GraphView;

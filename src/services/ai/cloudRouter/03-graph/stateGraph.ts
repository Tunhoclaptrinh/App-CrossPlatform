/**
 * A small state graph in the style of LangGraph: nodes read the state and
 * return the keys they change, edges (fixed or conditional) pick the next
 * node, and the run ends at END. Kept in-house because LangGraph JS pulls in
 * Node-only packages that do not build for React Native; the API mirrors it,
 * so nodes can move to LangGraph unchanged if that ever becomes possible.
 */
export const START = '__start__';
export const END = '__end__';

/** What every node and condition receives besides the state: stop signal and call options. */
export interface GraphConfig {
  signal?: AbortSignal;
}

export type GraphNode<S, C extends GraphConfig> = (state: S, config: C) => Partial<S> | Promise<Partial<S>>;
export type GraphCondition<S> = (state: S) => string;

/** Each step's name and the keys its node changed, for tests and debugging. */
export interface GraphStep<S> {
  node: string;
  update: Partial<S>;
}

export interface CompiledGraph<S, C extends GraphConfig> {
  invoke(state: S, config: C): Promise<S>;
  /** Same as invoke, plus the path the run took. */
  run(state: S, config: C): Promise<{ state: S; steps: GraphStep<S>[] }>;
}

/** Guards against a cycle that never reaches END (LangGraph's recursion limit). */
export const GRAPH_STEP_LIMIT = 25;

type Edge<S> = { to: string } | { condition: GraphCondition<S>; targets?: Record<string, string> };

export class StateGraph<S extends object, C extends GraphConfig = GraphConfig> {
  private nodes = new Map<string, GraphNode<S, C>>();
  private edges = new Map<string, Edge<S>>();

  addNode(name: string, node: GraphNode<S, C>): this {
    if (name === START || name === END || this.nodes.has(name)) throw new Error(`StateGraph: bad or duplicate node "${name}"`);
    this.nodes.set(name, node);
    return this;
  }

  addEdge(from: string, to: string): this {
    return this.setEdge(from, { to });
  }

  /** `condition` returns a node name, or a key of `targets` mapped to one. */
  addConditionalEdges(from: string, condition: GraphCondition<S>, targets?: Record<string, string>): this {
    return this.setEdge(from, { condition, targets });
  }

  compile(): CompiledGraph<S, C> {
    if (!this.edges.has(START)) throw new Error('StateGraph: no edge from START');
    for (const name of this.nodes.keys()) {
      if (!this.edges.has(name)) throw new Error(`StateGraph: node "${name}" has no outgoing edge`);
    }
    const nodes = new Map(this.nodes);
    const edges = new Map(this.edges);
    const next = (from: string, state: S): string => {
      const edge = edges.get(from)!;
      if ('to' in edge) return edge.to;
      const picked = edge.condition(state);
      const target = edge.targets ? edge.targets[picked] : picked;
      if (!target || (target !== END && !nodes.has(target))) throw new Error(`StateGraph: "${from}" went to unknown "${picked}"`);
      return target;
    };
    const run = async (initial: S, config: C) => {
      let state = initial;
      const steps: GraphStep<S>[] = [];
      let current = next(START, state);
      while (current !== END) {
        if (steps.length >= GRAPH_STEP_LIMIT) throw new Error(`StateGraph: more than ${GRAPH_STEP_LIMIT} steps`);
        const update = await nodes.get(current)!(state, config);
        // Like LangGraph's default reducer: each returned key replaces the old value.
        state = { ...state, ...update };
        steps.push({ node: current, update });
        current = next(current, state);
      }
      return { state, steps };
    };
    return {
      run,
      invoke: async (state, config) => (await run(state, config)).state,
    };
  }

  private setEdge(from: string, edge: Edge<S>): this {
    if (from === END || this.edges.has(from)) throw new Error(`StateGraph: bad or duplicate edge from "${from}"`);
    if ('to' in edge && edge.to !== END && !this.nodes.has(edge.to)) throw new Error(`StateGraph: unknown node "${edge.to}"`);
    this.edges.set(from, edge);
    return this;
  }
}

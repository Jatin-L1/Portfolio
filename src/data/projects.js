export const work = [
  {
    id: 'pulseq',
    question: 'Which job gets the next free worker?',
    intro: 'Imagine four workers are busy calculating prime numbers. A critical task arrives. It needs the next available slot, but one of the earlier jobs keeps failing. PulseQ makes that scheduling decision visible as it happens.',
    decision: 'Give retries room to breathe.',
    rationale: 'A failed job that retries immediately can keep a worker busy while other jobs wait. I used exponential backoff to space out attempts and jitter to stop several retries from landing at the same instant. The trade-off is a longer wait for a job that could have succeeded on the very next try.',
    experiment: 'Submit more than four tasks, then add one marked critical. Watch which task starts when a worker frees up. Turn on chaos mode and compare how long jobs spend waiting with how long they spend running.',
    name: 'PulseQ',
    type: 'Task orchestration',
    summary: 'A priority scheduler with four Node.js workers, automatic retries, and a live dashboard for watching jobs run.',
    stack: 'TypeScript / Node.js / MongoDB',
    photo: '/assets/pulseq-preview.webp',
    alt: 'PulseQ dashboard showing worker and request metrics',
  },
  {
    id: 'jaro',
    question: 'What happens when a teammate moves a card?',
    intro: 'A manager drags a card across a Kanban board. A teammate has the same task open in a personal view. Both need to see the new status, even though they have different permissions and different screens.',
    decision: 'Keep the permission check on the server.',
    rationale: 'A board can hide actions that a particular role cannot use, but a browser may be looking at an old version of the task. I put the role check on the server and used WebSockets to communicate the move. That gives the team one stored state to return to after a refresh.',
    experiment: 'Open a team board and a personal dashboard in separate sessions. Move an assigned card on the team board, watch the personal view, then refresh both. The saved lane should match the live update.',
    name: 'Jaro',
    type: 'Real-time collaboration',
    summary: 'A team workspace with role-based access, Kanban boards, and updates that stay in sync across connected browsers.',
    stack: 'Next.js / WebSockets / MongoDB',
    photo: '/assets/jaro-preview.webp',
    alt: 'Jaro project workspace interface',
  },
  {
    id: 'cdn',
    question: 'How far does the second request travel?',
    intro: 'A visitor asks for the same file twice. The first request may have to travel all the way to the origin. The next one can stop at a nearby server. I built this simulator to make the difference between those paths easy to inspect.',
    decision: 'Treat freshness and capacity separately.',
    rationale: 'An edge can be full of fresh content, or have plenty of room and still hold an expired file. A time limit decides whether an entry is usable. A least-recently-used list decides which entry leaves when space runs out. A hash map points directly to each list node so a hit can update its position in constant time.',
    experiment: 'Request a new file through the router, then repeat the request from the same location before the entry expires. Compare that route with a request near the other edge. A warm cache in Bengaluru tells you nothing about what is stored in Delhi.',
    name: 'CDN Simulator',
    type: 'Distributed caching',
    summary: 'A four-service network that routes requests to a nearby edge and tests what happens when a cache misses.',
    stack: 'Java / Spring Boot / LRU',
  },
];

export const projects = {
  pulseq: {
    title: 'PulseQ',
    category: 'Priority task orchestration',
    stack: ['TypeScript', 'Node.js Worker Threads', 'MongoDB', 'Next.js', 'Server-Sent Events (SSE)'],
    github: 'https://github.com/Jatin-L1/Pulse',
    preview: { src: '/assets/pulseq-preview.webp', label: 'PulseQ task orchestration interface' },
    bullets: [
      'Built a priority task scheduler that dispatches jobs to four Node.js worker threads.',
      'Added automatic retries with exponential backoff and persisted task state in MongoDB for recovery.',
      'Built a Next.js dashboard that streams queue latency and worker utilization over Server-Sent Events.'
    ],
    codeSnippet: `// Simplified priority calculation
function effectivePriority(task: Task, now: number): number {
  const base = priorityByLabel[task.priority];
  const aging = Math.floor((now - task.createdAt) / 10_000) * 0.1;
  return base + aging + deadlineBoost(task.deadline, now);
}

// Select the highest-ranked eligible task when a worker is free.
const ranked = [...eligibleTasks].sort((a, b) =>
  effectivePriority(b, now) - effectivePriority(a, now)
);`,
    architectureSteps: [
      { name: 'REST API', desc: 'Accepts new jobs through POST /api/tasks with scheduling metadata and a payload.' },
      { name: 'Priority queue and scheduler', desc: 'Ranks eligible jobs by priority, deadlines, and time already spent in the queue.' },
      { name: 'Four Node.js worker threads', desc: 'Execute jobs in parallel. Failed jobs can be retried with exponential backoff.' },
      { name: 'MongoDB Durable Store', desc: 'Persistent journal of task state, execution history, and fault recovery logs' },
      { name: 'SSE Telemetry Hub → Next.js Dashboard', desc: 'Real-time telemetry streaming worker saturation and queue latency' }
    ]
  },

  jaro: {
    title: 'Jaro',
    category: 'Real-time team workspace',
    stack: ['Next.js', 'React.js', 'Node.js', 'Express.js', 'WebSockets', 'JWT Authentication', 'React Flow DAG', 'Tailwind CSS'],
    github: 'https://github.com/Jatin-L1/Jaro',
    preview: { src: '/assets/jaro-preview.webp', label: 'Jaro workflow platform landing page' },
    bullets: [
      'Defined what admins, managers and executives can change, then checked permissions on the server.',
      'Built a drag-and-drop Kanban board and used React Flow to show how teams report to each other.',
      'Sent card moves over WebSockets so teammates could see updates without reloading their boards.'
    ],
    codeSnippet: `// Jaro — WebSocket Real-Time State Hub & RBAC Guard
import { verifyJWT } from "../middleware/auth";
import { Server } from "socket.io";

export function initCollaborationHub(server) {
  const io = new Server(server, { cors: { origin: "*" } });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    const user = verifyJWT(token);
    if (!user) return next(new Error("Unauthorized"));
    socket.user = user; // Attach role: 'Admin' | 'Manager' | 'Executive'
    next();
  });

  io.on("connection", (socket) => {
    socket.on("kanban:move_card", async ({ cardId, sourceLane, targetLane }) => {
      // Validate RBAC tier permissions before state broadcast
      const hasPermission = checkRBAC(socket.user.role, "MODIFY_KANBAN");
      if (!hasPermission) return socket.emit("error", "Forbidden");

      await TaskModel.findByIdAndUpdate(cardId, { lane: targetLane });
      socket.broadcast.emit("kanban:state_synced", { cardId, targetLane, user: socket.user.name });
    });
  });
}`,
    architectureSteps: [
      { name: 'User Client / Browser', desc: 'Next.js 14 frontend with interactive drag-and-drop Kanban & React Flow org hierarchy' },
      { name: 'JWT Auth & RBAC Gatekeeper', desc: 'Validates claims and enforces 3-tier governance (Admin, Manager, Executive)' },
      { name: 'WebSocket Real-Time Gateway', desc: 'Bidirectional sync hub managing room subscriptions and broadcast distribution' },
      { name: 'Optimistic State Reconciler', desc: 'Applies instantaneous local changes with automatic conflict rollback' },
      { name: 'Durable MongoDB Task Store', desc: 'ACID document storage for tasks, assignments, and audit events' }
    ]
  },

  cdn: {
    title: 'CDN Simulator',
    category: 'Distributed Content Delivery Network Simulation',
    stack: ['Java 21', 'Spring Boot 3', 'Haversine Algorithm', 'Custom O(1) LRU Cache', 'Multi-Node Topology', 'TTL Expiration'],
    github: 'https://github.com/Jatin-L1/CDN-Simulator',
    bullets: [
      'Built a four-service CDN simulation in Java 21 and Spring Boot with an origin, a router, and two edge nodes.',
      'Implemented constant-time LRU cache operations with a hash map and doubly linked list, plus TTL expiration.',
      'Used the Haversine formula to select the nearest healthy edge and fall back to an alternate node or the origin.'
    ],
    codeSnippet: `// CDN Haversine Router & O(1) LRU Cache Engine
public class CDNGeoRouter {
    private final List<EdgeNodeClient> edgeNodes;

    public EdgeResponse routeAndFetch(ClientRequest request) {
        // Haversine formula identifies geometrically closest edge node
        EdgeNodeClient optimalEdge = edgeNodes.stream()
            .filter(EdgeNodeClient::isHealthy)
            .min(Comparator.comparingDouble(edge ->
                Haversine.distance(request.lat(), request.lon(), edge.lat(), edge.lon())
            ))
            .orElse(originFallbackClient);

        // Check the nearest edge before contacting the origin.
        CacheEntry entry = optimalEdge.getCache().get(request.resourceKey());
        if (entry != null && !entry.isExpired()) {
            return new EdgeResponse(entry.payload(), "CACHE_HIT");
        }

        // Cache Miss / Outage: Failover to Alternate Edge or Origin Server
        byte[] payload = originFallbackClient.fetch(request.resourceKey());
        optimalEdge.getCache().put(request.resourceKey(), payload, TTL_MINUTES);
        return new EdgeResponse(payload, "CACHE_MISS_BACKFILLED");
    }
}`,
    architectureSteps: [
      { name: 'Client HTTP Request with Geolocation', desc: 'Incoming client request tagged with geographic latitude and longitude' },
      { name: 'Haversine Strategy Router', desc: 'Calculates shortest spherical distance to select optimal Edge Server' },
      { name: 'Edge cache', desc: 'Looks up content in constant time and checks its expiry before serving it.' },
      { name: 'Failover', desc: 'Tries an alternate edge when the nearest one is unavailable, then falls back to the origin.' },
      { name: 'Asynchronous Cache Backfill', desc: 'TTL-stamped cache hydration ensures future requests hit localized edge' }
    ]
  }
};

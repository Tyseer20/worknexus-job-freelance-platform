import 'package:flutter/material.dart';
import 'screens/freelance_screen.dart';
import 'screens/jobs_screen.dart';
import 'screens/partners_sponsors_screen.dart';
import 'screens/workspace_screen.dart';
import 'state/app_state.dart';

void main() {
  runApp(const WorkNexusApp());
}

class WorkNexusApp extends StatelessWidget {
  const WorkNexusApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'WorkNexus',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0F766E),
          surface: const Color(0xFFF8FAFC),
        ),
        useMaterial3: true,
        cardTheme: CardThemeData(
          elevation: 0,
          color: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
        ),
      ),
      home: const WorkNexusShell(),
    );
  }
}

class WorkNexusShell extends StatefulWidget {
  final AppState? injectedState;
  final bool autoLoad;
  const WorkNexusShell({super.key, this.injectedState, this.autoLoad = true});

  @override
  State<WorkNexusShell> createState() => _WorkNexusShellState();
}

class _WorkNexusShellState extends State<WorkNexusShell> {
  late final AppState _state;
  int _tab = 0;

  @override
  void initState() {
    super.initState();
    _state = widget.injectedState ?? AppState();
    _state.addListener(_onState);
    if (widget.autoLoad) {
      _state.loadAll();
    }
  }

  void _onState() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _state.removeListener(_onState);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      JobsScreen(state: _state),
      FreelanceScreen(state: _state),
      PartnersSponsorsScreen(state: _state),
      WorkspaceScreen(state: _state),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('WorkNexus', style: TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          PopupMenuButton<String>(
            onSelected: (role) => _state.switchDemoRole(role),
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'candidate', child: Text('Candidate')),
              PopupMenuItem(value: 'recruiter', child: Text('Recruiter')),
              PopupMenuItem(value: 'freelancer', child: Text('Freelancer')),
              PopupMenuItem(value: 'client', child: Text('Client')),
              PopupMenuItem(value: 'partner', child: Text('Partner · شركة مساهمة')),
              PopupMenuItem(value: 'supporter', child: Text('Supporter · داعم للموقع')),
            ],
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Chip(
                avatar: const Icon(Icons.switch_account, size: 16),
                label: Text(
                  _state.user?.role.toUpperCase() ?? 'DEMO ROLE',
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                ),
              ),
            ),
          ),
        ],
      ),
      body: _state.loading && _state.jobs.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : pages[_tab],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (idx) => setState(() => _tab = idx),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.work_outline), selectedIcon: Icon(Icons.work), label: 'Jobs'),
          NavigationDestination(icon: Icon(Icons.laptop_mac), label: 'Freelance'),
          NavigationDestination(icon: Icon(Icons.handshake_outlined), label: 'Partners'),
          NavigationDestination(icon: Icon(Icons.dashboard_outlined), label: 'Workspace'),
        ],
      ),
    );
  }
}

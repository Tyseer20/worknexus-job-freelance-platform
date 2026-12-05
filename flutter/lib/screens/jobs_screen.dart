import 'package:flutter/material.dart';
import '../models/models.dart';
import '../state/app_state.dart';

class JobsScreen extends StatefulWidget {
  final AppState state;
  const JobsScreen({super.key, required this.state});

  @override
  State<JobsScreen> createState() => _JobsScreenState();
}

class _JobsScreenState extends State<JobsScreen> {
  String _workMode = 'all';
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _showSnack(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  Future<void> _applyToJob(JobItem job) async {
    if (widget.state.user == null) {
      _showSnack('Switch to a Demo Role from the top-right badge first.');
      return;
    }
    final noteCtrl = TextEditingController();
    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Apply to ${job.title}'),
        content: TextField(
          controller: noteCtrl,
          maxLines: 3,
          decoration: const InputDecoration(
            hintText: 'Share relevant projects and experience...',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Submit')),
        ],
      ),
    );
    if (submitted == true) {
      try {
        await widget.state.api.post('/jobs/${job.id}/apply', {'coverNote': noteCtrl.text});
        await widget.state.loadAll(workMode: _workMode, query: _searchController.text);
        _showSnack('Application submitted!');
      } catch (e) {
        _showSnack(e.toString().replaceFirst('Exception: ', ''));
      }
    }
  }

  Future<void> _postJobDialog() async {
    if (widget.state.user == null) {
      _showSnack('Activate Recruiter or Partner persona in the top bar first.');
      return;
    }
    final titleCtrl = TextEditingController();
    final locCtrl = TextEditingController(text: 'Global Remote');
    final descCtrl = TextEditingController();
    String mode = 'remote';

    final created = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          title: const Text('Post New Job'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Job Title')),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  initialValue: mode,
                  items: const [
                    DropdownMenuItem(value: 'remote', child: Text('Remote')),
                    DropdownMenuItem(value: 'hybrid', child: Text('Hybrid')),
                    DropdownMenuItem(value: 'onsite', child: Text('On-site')),
                  ],
                  onChanged: (v) => setModalState(() => mode = v ?? 'remote'),
                  decoration: const InputDecoration(labelText: 'Work Mode'),
                ),
                const SizedBox(height: 8),
                TextField(controller: locCtrl, decoration: const InputDecoration(labelText: 'Location')),
                const SizedBox(height: 8),
                TextField(
                  controller: descCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(labelText: 'Role Description'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Publish')),
          ],
        ),
      ),
    );

    if (created == true && titleCtrl.text.trim().isNotEmpty) {
      try {
        await widget.state.api.post('/jobs', {
          'title': titleCtrl.text.trim(),
          'workMode': mode,
          'location': locCtrl.text.trim(),
          'description': descCtrl.text.trim().isEmpty ? 'Exciting engineering opportunity.' : descCtrl.text.trim(),
          'salaryMin': 120000,
          'salaryMax': 165000,
        });
        await widget.state.loadAll(workMode: _workMode, query: _searchController.text);
        _showSnack('Job published!');
      } catch (e) {
        _showSnack(e.toString().replaceFirst('Exception: ', ''));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final jobs = widget.state.jobs;
    return RefreshIndicator(
      onRefresh: () => widget.state.loadAll(workMode: _workMode, query: _searchController.text),
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: Stack(
              children: [
                Image.asset('assets/images/hero-workspace.jpg', height: 150, width: double.infinity, fit: BoxFit.cover),
                Container(
                  height: 150,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.bottomCenter,
                      end: Alignment.topCenter,
                      colors: [Colors.black.withValues(alpha: 0.72), Colors.transparent],
                    ),
                  ),
                ),
                Positioned(
                  left: 16,
                  right: 16,
                  bottom: 14,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'WorkNexus Jobs',
                              style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold),
                            ),
                            Text(
                              'Corporate, Startup & Partner-Backed Roles',
                              style: TextStyle(color: Colors.white70, fontSize: 12),
                            ),
                          ],
                        ),
                      ),
                      FilledButton.icon(
                        onPressed: _postJobDialog,
                        icon: const Icon(Icons.add, size: 16),
                        label: const Text('Post'),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _searchController,
            onSubmitted: (v) => widget.state.loadAll(workMode: _workMode, query: v),
            decoration: InputDecoration(
              hintText: 'Search roles, companies, locations...',
              prefixIcon: const Icon(Icons.search),
              filled: true,
              fillColor: Colors.white,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
            ),
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: ['all', 'remote', 'hybrid', 'onsite'].map((mode) {
                final selected = _workMode == mode;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(mode == 'all' ? 'All Modes' : mode.toUpperCase()),
                    selected: selected,
                    onSelected: (_) {
                      setState(() => _workMode = mode);
                      widget.state.loadAll(workMode: mode, query: _searchController.text);
                    },
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 12),
          if (widget.state.errorMessage != null)
            Card(
              color: Colors.amber.shade50,
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Text('API Notice: ${widget.state.errorMessage}'),
              ),
            ),
          ...jobs.map((job) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              job.companyName,
                              style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF0F766E), fontSize: 12),
                            ),
                          ),
                          if (job.isPartnerBacked)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: const Color(0xFFCCFBF1),
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: const Text('شركة مساهمة', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold)),
                            ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(job.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 6),
                      Text(job.description, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, color: Colors.black87)),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          Chip(label: Text(job.workMode.toUpperCase(), style: const TextStyle(fontSize: 11))),
                          Chip(label: Text(job.location, style: const TextStyle(fontSize: 11))),
                          Chip(
                            label: Text(
                              '\$${(job.salaryMin / 1000).round()}k–\$${(job.salaryMax / 1000).round()}k',
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          OutlinedButton.icon(
                            onPressed: () async {
                              if (widget.state.user == null) {
                                _showSnack('Switch to a Demo Role first.');
                                return;
                              }
                              await widget.state.api.post('/jobs/${job.id}/save', {});
                              await widget.state.loadAll(workMode: _workMode, query: _searchController.text);
                            },
                            icon: Icon(job.saved ? Icons.bookmark : Icons.bookmark_border, size: 16),
                            label: Text(job.saved ? 'Saved' : 'Save'),
                          ),
                          const SizedBox(width: 8),
                          FilledButton(
                            onPressed: job.applied ? null : () => _applyToJob(job),
                            child: Text(job.applied ? 'Applied' : 'Apply Now'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              )),
        ],
      ),
    );
  }
}

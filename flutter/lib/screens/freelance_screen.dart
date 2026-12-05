import 'package:flutter/material.dart';
import '../state/app_state.dart';

class FreelanceScreen extends StatefulWidget {
  final AppState state;
  const FreelanceScreen({super.key, required this.state});

  @override
  State<FreelanceScreen> createState() => _FreelanceScreenState();
}

class _FreelanceScreenState extends State<FreelanceScreen> {
  int _segment = 0;

  void _snack(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  Future<void> _orderService(String serviceId, String title) async {
    if (widget.state.user == null) {
      _snack('Switch to Client persona in the top bar to order services.');
      return;
    }
    try {
      await widget.state.api.post('/freelance/services/$serviceId/order', {});
      await widget.state.loadAll();
      _snack('Ordered "$title"! Active contract added to Workspace.');
    } catch (e) {
      _snack(e.toString().replaceFirst('Exception: ', ''));
    }
  }

  Future<void> _submitProposal(String projectId) async {
    if (widget.state.user == null) {
      _snack('Switch to Freelancer persona to bid on projects.');
      return;
    }
    final letterCtrl = TextEditingController();
    final priceCtrl = TextEditingController(text: '4500');
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Submit Proposal'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: priceCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Bid USD')),
            const SizedBox(height: 8),
            TextField(controller: letterCtrl, maxLines: 3, decoration: const InputDecoration(labelText: 'Proposal & Deliverables')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Send Bid')),
        ],
      ),
    );
    if (ok == true) {
      try {
        await widget.state.api.post('/freelance/projects/$projectId/proposals', {
          'coverLetter': letterCtrl.text.trim().isEmpty ? 'Ready to deliver end-to-end.' : letterCtrl.text.trim(),
          'proposedPrice': int.tryParse(priceCtrl.text) ?? 4500,
          'deliveryDays': 14,
        });
        await widget.state.loadAll();
        _snack('Proposal submitted!');
      } catch (e) {
        _snack(e.toString().replaceFirst('Exception: ', ''));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final services = widget.state.services;
    final projects = widget.state.projects;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: Image.asset('assets/images/remote-freelance.jpg', height: 130, width: double.infinity, fit: BoxFit.cover),
        ),
        const SizedBox(height: 12),
        SegmentedButton<int>(
          segments: [
            ButtonSegment(value: 0, label: Text('Services (${services.length})'), icon: const Icon(Icons.work_outline)),
            ButtonSegment(value: 1, label: Text('Client Briefs (${projects.length})'), icon: const Icon(Icons.assignment_outlined)),
          ],
          selected: {_segment},
          onSelectionChanged: (s) => setState(() => _segment = s.first),
        ),
        const SizedBox(height: 14),
        if (_segment == 0)
          ...services.map((srv) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(srv.category, style: const TextStyle(color: Color(0xFF0F766E), fontWeight: FontWeight.bold, fontSize: 12)),
                          Text('\$${srv.price}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(srv.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 4),
                      Text(srv.description, style: const TextStyle(fontSize: 13)),
                      const SizedBox(height: 8),
                      ...srv.deliverables.map((d) => Padding(
                            padding: const EdgeInsets.only(bottom: 3),
                            child: Row(
                              children: [
                                const Icon(Icons.check_circle, size: 14, color: Color(0xFF0F766E)),
                                const SizedBox(width: 6),
                                Expanded(child: Text(d, style: const TextStyle(fontSize: 12))),
                              ],
                            ),
                          )),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('${srv.freelancerName} · ${srv.deliveryDays}d', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                          FilledButton(onPressed: () => _orderService(srv.id, srv.title), child: const Text('Order Package')),
                        ],
                      ),
                    ],
                  ),
                ),
              ))
        else
          ...projects.map((prj) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(prj.category, style: const TextStyle(color: Color(0xFF0F766E), fontWeight: FontWeight.bold, fontSize: 12)),
                          Chip(label: Text(prj.status.toUpperCase(), style: const TextStyle(fontSize: 10))),
                        ],
                      ),
                      Text(prj.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 6),
                      Text(prj.description, style: const TextStyle(fontSize: 13)),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('\$${prj.budgetMin}–\$${prj.budgetMax} · ${prj.proposalsCount} bids', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                          if (prj.status == 'open')
                            FilledButton(onPressed: () => _submitProposal(prj.id), child: const Text('Submit Bid')),
                        ],
                      ),
                    ],
                  ),
                ),
              )),
      ],
    );
  }
}

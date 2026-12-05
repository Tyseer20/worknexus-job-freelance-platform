import 'package:flutter/material.dart';
import '../state/app_state.dart';

class WorkspaceScreen extends StatelessWidget {
  final AppState state;
  const WorkspaceScreen({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final user = state.user;
    if (user == null) {
      return Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.account_circle_outlined, size: 64, color: Color(0xFF0F766E)),
            const SizedBox(height: 12),
            const Text('Select a Role Persona', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 6),
            const Text('Switch seamlessly between all 6 roles sharing the live backend API.', textAlign: TextAlign.center),
            const SizedBox(height: 20),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              alignment: WrapAlignment.center,
              children: ['candidate', 'recruiter', 'freelancer', 'client', 'partner', 'supporter']
                  .map((role) => FilledButton.tonal(
                        onPressed: () => state.switchDemoRole(role),
                        child: Text(role.toUpperCase()),
                      ))
                  .toList(),
            ),
          ],
        ),
      );
    }

    final apps = (state.dashboard['applications'] as List?) ?? [];
    final incoming = (state.dashboard['incomingApplicants'] as List?) ?? [];
    final contracts = (state.dashboard['contracts'] as List?) ?? [];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: ListTile(
            leading: CircleAvatar(
              backgroundColor: const Color(0xFF0F766E),
              child: Text(user.avatarInitials, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
            ),
            title: Text(user.name, style: const TextStyle(fontWeight: FontWeight.bold)),
            subtitle: Text('${user.role.toUpperCase()} · ${user.title}'),
            trailing: IconButton(icon: const Icon(Icons.logout), onPressed: state.logout),
          ),
        ),
        const SizedBox(height: 14),
        Text('My Job Applications (${apps.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        const SizedBox(height: 6),
        ...apps.map((a) => Card(
              child: ListTile(
                title: Text(a['jobTitle'] ?? ''),
                subtitle: Text('${a['companyName']} · ${a['location']}'),
                trailing: Chip(label: Text((a['status'] ?? '').toString().toUpperCase(), style: const TextStyle(fontSize: 10))),
              ),
            )),
        const SizedBox(height: 14),
        Text('Recruiter Pipeline (${incoming.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        const SizedBox(height: 6),
        ...incoming.map((inc) => Card(
              child: ListTile(
                title: Text('${inc['candidateName']} — ${inc['jobTitle']}'),
                subtitle: Text(inc['coverNote'] ?? ''),
                trailing: DropdownButton<String>(
                  value: inc['status'] as String?,
                  items: ['submitted', 'reviewing', 'interview', 'offer', 'rejected']
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (next) async {
                    if (next != null) {
                      await state.api.patch('/jobs/applications/${inc['id']}/status', {'status': next});
                      await state.loadAll();
                    }
                  },
                ),
              ),
            )),
        const SizedBox(height: 14),
        Text('Active Contracts (${contracts.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        const SizedBox(height: 6),
        ...contracts.map((ctr) {
          final milestones = (ctr['milestones'] as List?) ?? [];
          return Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(ctr['title'] ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  Text('${ctr['clientName']} ↔ ${ctr['freelancerName']} · \$${ctr['amount']}', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                  const Divider(),
                  ...milestones.map((m) => Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(child: Text('${m['title']} (\$${m['amount']})', style: const TextStyle(fontSize: 12))),
                          DropdownButton<String>(
                            value: m['status'] as String?,
                            items: ['pending', 'in_progress', 'submitted', 'approved']
                                .map((st) => DropdownMenuItem(value: st, child: Text(st)))
                                .toList(),
                            onChanged: (next) async {
                              if (next != null) {
                                await state.api.patch('/freelance/contracts/${ctr['id']}/milestones/${m['id']}', {'status': next});
                                await state.loadAll();
                              }
                            },
                          ),
                        ],
                      )),
                ],
              ),
            ),
          );
        }),
      ],
    );
  }
}

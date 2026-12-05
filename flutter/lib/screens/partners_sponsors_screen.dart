import 'package:flutter/material.dart';
import '../state/app_state.dart';

class PartnersSponsorsScreen extends StatefulWidget {
  final AppState state;
  const PartnersSponsorsScreen({super.key, required this.state});

  @override
  State<PartnersSponsorsScreen> createState() => _PartnersSponsorsScreenState();
}

class _PartnersSponsorsScreenState extends State<PartnersSponsorsScreen> {
  void _snack(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  Future<void> _becomeSupporter() async {
    final nameCtrl = TextEditingController(text: widget.state.user?.name ?? '');
    final msgCtrl = TextEditingController();
    int amount = 500;

    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          title: const Text('Support Platform (داعم للموقع)'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Supporter Name')),
              const SizedBox(height: 8),
              DropdownButtonFormField<int>(
                initialValue: amount,
                items: const [
                  DropdownMenuItem(value: 150, child: Text('Community Backer · \$150')),
                  DropdownMenuItem(value: 500, child: Text('Silver Patron · \$500')),
                  DropdownMenuItem(value: 1500, child: Text('Gold Patron · \$1,500')),
                  DropdownMenuItem(value: 5000, child: Text('Founding Sponsor · \$5,000')),
                ],
                onChanged: (v) => setModalState(() => amount = v ?? 500),
                decoration: const InputDecoration(labelText: 'Sponsorship Tier'),
              ),
              const SizedBox(height: 8),
              TextField(controller: msgCtrl, decoration: const InputDecoration(labelText: 'Public Message')),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Confirm Pledge')),
          ],
        ),
      ),
    );

    if (ok == true && nameCtrl.text.trim().isNotEmpty) {
      final tierMap = {
        150: 'Community Backer',
        500: 'Silver Patron',
        1500: 'Gold Patron',
        5000: 'Founding Sponsor',
      };
      await widget.state.api.post('/sponsors', {
        'supporterName': nameCtrl.text.trim(),
        'tier': tierMap[amount] ?? 'Community Backer',
        'amount': amount,
        'message': msgCtrl.text.trim().isEmpty ? 'Supporting open talent & remote engineering.' : msgCtrl.text.trim(),
      });
      await widget.state.loadAll();
      _snack('Thank you for supporting WorkNexus (داعم للموقع)!');
    }
  }

  @override
  Widget build(BuildContext context) {
    final partners = widget.state.partners;
    final supporters = widget.state.supporters;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: Image.asset('assets/images/partner-summit.jpg', height: 140, width: double.infinity, fit: BoxFit.cover),
        ),
        const SizedBox(height: 16),
        const Text(
          'Contributing Partners · شركة مساهمة',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        ...partners.map((p) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(child: Text(p.companyName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15))),
                        Chip(label: Text('${p.tier} · ${p.arabicLabel}', style: const TextStyle(fontSize: 10))),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(p.contributionSummary, style: const TextStyle(fontSize: 13)),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      children: p.coHostedInitiatives
                          .map((i) => Chip(label: Text(i, style: const TextStyle(fontSize: 11))))
                          .toList(),
                    ),
                  ],
                ),
              ),
            )),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Supporters · داعم للموقع', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  Text('Total Backed: \$${widget.state.totalPledged}', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                ],
              ),
            ),
            FilledButton.icon(
              onPressed: _becomeSupporter,
              icon: const Icon(Icons.favorite, size: 16),
              label: const Text('Support'),
            ),
          ],
        ),
        const SizedBox(height: 10),
        ...supporters.map((s) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(s.supporterName, style: const TextStyle(fontWeight: FontWeight.bold)),
                subtitle: Text('${s.tier} · ${s.arabicLabel}\n"${s.message}"'),
                isThreeLine: true,
                trailing: Text('\$${s.amount}', style: const TextStyle(fontWeight: FontWeight.w800, color: Color(0xFFBE123C))),
              ),
            )),
      ],
    );
  }
}

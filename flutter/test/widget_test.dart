import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:worknexus_mobile/main.dart';
import 'package:worknexus_mobile/models/models.dart';
import 'package:worknexus_mobile/state/app_state.dart';

void main() {
  testWidgets('WorkNexus shell renders navigation tabs and seeded jobs', (WidgetTester tester) async {
    final state = AppState();
    state.jobs = [
      JobItem(
        id: 'job-test',
        title: 'Staff Systems Engineer',
        department: 'Engineering',
        workMode: 'remote',
        location: 'Global Remote',
        salaryMin: 160000,
        salaryMax: 200000,
        description: 'Build distributed telemetry systems.',
        requirements: const ['TypeScript'],
        isPartnerBacked: true,
        companyName: 'Veridian Cloud',
        companyCover: '/images/hero-workspace.jpg',
      ),
    ];

    await tester.pumpWidget(
      MaterialApp(home: WorkNexusShell(injectedState: state, autoLoad: false)),
    );

    expect(find.text('WorkNexus'), findsOneWidget);
    expect(find.text('Staff Systems Engineer'), findsOneWidget);
    expect(find.text('Freelance'), findsOneWidget);
    expect(find.text('Partners'), findsOneWidget);
    expect(find.text('Workspace'), findsOneWidget);
  });
}

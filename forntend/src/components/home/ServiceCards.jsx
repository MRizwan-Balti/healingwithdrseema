// import { Brain, HeartHandshake, Users, Baby, Moon, Sprout } from 'lucide-react';

// export const SERVICES = [
//   { icon: Brain, title: 'Anxiety and stress', text: 'Support for constant worry, panic, and pressure from work or study.' },
//   { icon: Moon, title: 'Depression and low mood', text: 'Talk therapy for sadness, loss of interest, and exhaustion.' },
//   { icon: HeartHandshake, title: 'Relationships', text: 'Help with communication, conflict, and difficult life changes.' },
//   { icon: Users, title: 'Family and couples', text: 'Sessions for partners and families working through problems together.' },
//   { icon: Baby, title: 'Child and teen', text: 'Age-appropriate support for school, behavior, and emotions.' },
//   { icon: Sprout, title: 'Grief and life transitions', text: 'A steady space to process loss, change, and new beginnings.' },
// ];

// export default function ServiceCards({ limit }) {
//   return (
//     <div className="cards">
//       {SERVICES.slice(0, limit || SERVICES.length).map(({ icon: Icon, title, text }) => (
//         <article className="card" key={title}>
//           <div className="icon"><Icon aria-hidden="true" /></div>
//           <h3>{title}</h3>
//           <p>{text}</p>
//         </article>
//       ))}
//     </div>
//   );
// }

//new code
import { ShieldAlert, Activity, Sparkles } from 'lucide-react';

export const SERVICES = [
  { 
    icon: ShieldAlert, 
    title: '1. Clinical Trauma Recovery', 
    text: 'Childhood and complex trauma, trauma-informed psychotherapy, anxiety regulation, grief, and psychological wellbeing.' 
  },
  { 
    icon: Activity, 
    title: '2. Mind–Body Wellbeing', 
    text: 'Bridging clinical work with emotional regulation through mindfulness, guided meditation, grounding practices, and stress-management workshops.' 
  },
  { 
    icon: Sparkles, 
    title: '3. Spiritual & Energy Wellbeing', 
    text: 'Holistic complementary services including Reiki sessions, chakra-inspired meditation, and personal reflection rituals to support inner peace.' 
  },
];

export default function ServiceCards({ limit }) {
  return (
    <div className="cards">
      {SERVICES.slice(0, limit || SERVICES.length).map(({ icon: Icon, title, text }) => (
        <article className="card" key={title}>
          <div className="icon"><Icon aria-hidden="true" /></div>
          <h3>{title}</h3>
          <p>{text}</p>
        </article>
      ))}
    </div>
  );
}
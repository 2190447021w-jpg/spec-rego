// L061-sprintf regression cases. Each query binds the string to x.
// Expected bindings and errors come from OPA v1.23.0 eval --format json.
import { RegoError, rego } from '../src/index.js';

const cases = [
  {
    "id": "L061-sprintf.check-text", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v;%s;%q;%#v;%v\", [\"\\nhello\", true, false, null, [\"α\", true, 1.0, 1e3, {\"x\": 3}]]) = x",
    "expect": {"result":[{"x":"\nhello;true;\"false\";\"null\";[\"α\", true, 1.0, 1e3, {\"x\": 3}]"}]}
  },
  {
    "id": "L061-sprintf.check-type-field", "leaf": "L061-sprintf",
    "query": "sprintf(\"%010.2T|%#T|%-8.4T|%.5T|%.0T\", [1,1.0,12345678901234567890,{\"x\":1},\"x\"]) = x",
    "expect": {"result":[{"x":"00000000in|float64|*big    |strin|"}]}
  },
  {
    "id": "L061-sprintf.check-prefix", "leaf": "L061-sprintf",
    "query": "sprintf(\"%#08x %+#08X %#o %#O %O %#b %#.0b|%+.0d|%08.0d|%08.3d\", [15,-15,8,8,8,6,0,0,0,12]) = x",
    "expect": {"result":[{"x":"0x0000000f -0X000000F 010 0o010 0o10 0b110 ||        |     012"}]}
  },
  {
    "id": "L061-sprintf.check-signs", "leaf": "L061-sprintf",
    "query": "sprintf(\"%+v|% v|%+ d|%-+08d|%#6.4x|%0-6d|%+05d|%+05d\", [123,32,43,65,-1,0,-7,8]) = x",
    "expect": {"result":[{"x":"123| 32|+43|+65     |-0x0001|0     |-0007|+0008"}]}
  },
  {
    "id": "L061-sprintf.check-big-width", "leaf": "L061-sprintf",
    "query": "sprintf(\"%#025[1]x|%#025[1]X|%#025.23[1]o|%#025.22[1]O|%-025[1]s|%030.25[1]d\", [-9223372036854775809]) = x",
    "expect": {"result":[{"x":"-0x0000008000000000000001|-0X0000008000000000000001|-001000000000000000000001|-0o1000000000000000000001|-9223372036854775809     |    -0000009223372036854775809"}]}
  },
  {
    "id": "L061-sprintf.check-decimal-types", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v %v %v %v %v %v %v %v %v %v %v %v\", [1.000, 1e3, 1000000,1000000.0,1e-4,1e-5,-0,-0.0000,1e309,-2E+308,1e-500,-1e-500]) = x",
    "expect": {"result":[{"x":"1 1000 1000000 1e+06 0.0001 1e-05 0 -0 1e309 -2E+308 0 -0"}]}
  },
  {
    "id": "L061-sprintf.check-leading-dot", "leaf": "L061-sprintf",
    "query": "sprintf(\"%T %f %g %g %v %f\", [ .00, .1, -.25, .18e+2, -.001E-4, -.0]) = x",
    "expect": {"result":[{"x":"float64 0.100000 -0.25 18 -1e-07 -0.000000"}]}
  },
  {
    "id": "L061-sprintf.check-nested-dot", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v %s\", [[.0, -.5, .200e3], {1:.75}]) = x",
    "expect": {"result":[{"x":"[.0, -.5, .200e3] {1: .75}"}]}
  },
  {
    "id": "L061-sprintf.check-ties", "leaf": "L061-sprintf",
    "query": "sprintf(\"%.0f %.0f %.0f %.1f %.2f %.2f %.0e %.0g %.2g\", [0.5,1.5,2.5,1.25,2.675,1.005,9.5,9.5,99.99]) = x",
    "expect": {"result":[{"x":"0 2 2 1.2 2.67 1.00 1e+01 1e+01 1e+02"}]}
  },
  {
    "id": "L061-sprintf.check-float-sign", "leaf": "L061-sprintf",
    "query": "sprintf(\"%+08.2f|%08.2f|% 10.1e|%-08.2F|%.0E|%#06.0g|%+g\", [1.5,-0.0,-5.0,1.0,0.0123,1.5,1e-5]) = x",
    "expect": {"result":[{"x":"+0001.50|-0000.00|  -5.0e+00|1.00    |1E-02|00002.|+1e-05"}]}
  },
  {
    "id": "L061-sprintf.check-subnormal", "leaf": "L061-sprintf",
    "query": "sprintf(\"%[1]b %[1]x %[1]e %[1]f %[1]g %#[1]X\", [5e-324]) = x",
    "expect": {"result":[{"x":"1p-1074 0x1p-1074 4.940656e-324 0.000000 5e-324 0X1.P-1074"}]}
  },
  {
    "id": "L061-sprintf.check-hex-float", "leaf": "L061-sprintf",
    "query": "sprintf(\"%[1]x %[1]X %#[1]x %#[1]X %+.2[1]x %022.3[1]X %.0[1]x %[1]b\", [-1.875]) = x",
    "expect": {"result":[{"x":"-0x1.ep+00 -0X1.EP+00 -0x1.e000p+00 -0X1.EP+00 -0x1.e0p+00 -00000000000X1.E00P+00 -0x1p+01 -8444249301319680p-52"}]}
  },
  {
    "id": "L061-sprintf.check-hex-bytes", "leaf": "L061-sprintf",
    "query": "sprintf(\"%x %.1X %.2x %.3x %.4x % #X %#08.1x %#.0x\", [\"🙂\", \"🙂\", \"🙂\", \"🙂\", \"🙂\", \"à日\", \"a\", \"abc\"]) = x",
    "expect": {"result":[{"x":"f09f9982 F0 f09f f09f99 f09f9982 0XC3 0XA0 0XE6 0X97 0XA5 00000x61 "}]}
  },
  {
    "id": "L061-sprintf.check-runes", "leaf": "L061-sprintf",
    "query": "sprintf(\"%6.2s|%-5.3v|%04s|%.2s|%7.1q|%#6.2v|%.0s\", [\"🙂你a\", \"e\\u0301abc\", \"я😇\", \"👨‍👩‍👧‍👦\", \"🎈🎈\", \"🙂🙃😇\", \"ok\"]) = x",
    "expect": {"result":[{"x":"    🙂你|éa  |00я😇|👨‍|    \"🎈\"|  \"🙂🙃\"|"}]}
  },
  {
    "id": "L061-sprintf.check-hex-surrogate", "leaf": "L061-sprintf",
    "query": "sprintf(\"%q|%x|%+q\", [\"\\uD800\", \"\\uDFFF\", \"\\uD800\\uDFFF\"]) = x",
    "expect": {"result":[{"x":"\"�\"|efbfbd|\"\\U000103ff\""}]}
  },
  {
    "id": "L061-sprintf.check-stars", "leaf": "L061-sprintf",
    "query": "sprintf(\"%*.*f %0*d|%*.*s|%.*x\", [7,2,3.14159,-8,7,-4,2,\"😄你好\",1,\"🎈\"]) = x",
    "expect": {"result":[{"x":"   3.14 7       |😄你  |f0"}]}
  },
  {
    "id": "L061-sprintf.check-indexed-stars", "leaf": "L061-sprintf",
    "query": "sprintf(\"%[3]*.[2]*[1]f|%[4]*[5]s|%[6]*% %d\", [3.125,2,8,-5,\"日\",3,20]) = x",
    "expect": {"result":[{"x":"    3.12|日    |% 20"}]}
  },
  {
    "id": "L061-sprintf.check-bad-stars", "leaf": "L061-sprintf",
    "query": "sprintf(\"%*d|%.*f|%*.*s|%*v|%.*[1]s\", [1.0,6,-3,1.5,\"x\",null,\"abc\",1000001,3,1.0]) = x",
    "expect": {"result":[{"x":"%!(BADWIDTH)6|%!(BADPREC)1.500000|%!(BADWIDTH)%!(BADPREC)abc|%!(BADWIDTH)3|%!(BADPREC)%!s(float64=1)"}]}
  },
  {
    "id": "L061-sprintf.check-index-dimensions", "leaf": "L061-sprintf",
    "query": "sprintf(\"%[1]2d %v %.[2]3d %[3].5d %d %[4][3]s %d\", [1,2,3,4,5]) = x",
    "expect": {"result":[{"x":"%!d(BADINDEX) 1 002 %!d(BADINDEX) 3 %![(int64=4)3]s 5"}]}
  },
  {
    "id": "L061-sprintf.check-bad-trailer", "leaf": "L061-sprintf",
    "query": "sprintf(\"abc%.*\", [\"hi\",\"x\",1]) = x",
    "expect": {"result":[{"x":"abc%!(BADPREC)%!(NOVERB)%!(EXTRA string=x, int64=1)"}]}
  },
  {
    "id": "L061-sprintf.check-strict-format-type", "leaf": "L061-sprintf",
    "query": "sprintf(input, [\"a\"]) = x",
    "input": "4", "strict": true,
    "expect": {"error":{"code":"eval_type_error","message":"sprintf: operand 1 must be string but got number"}}
  },
  {
    "id": "L061-sprintf.check-strict-array-type", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v\", input) = x",
    "input": "{}", "strict": true,
    "expect": {"error":{"code":"eval_type_error","message":"sprintf: operand 2 must be array but got object"}}
  },
  {
    "id": "L061-sprintf.check-nonstrict-array-type", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v\", input) = x",
    "input": "{}", "strict": false,
    "expect": {"result":[]}
  },
  {
    "id": "L061-sprintf.check-format-type", "leaf": "L061-sprintf",
    "query": "sprintf(1,[]) = x",
    "expect": {"error":{"code":"rego_type_error","message":"sprintf: invalid argument(s)"}}
  },
  {
    "id": "L061-sprintf.check-arity", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v\") = x",
    "expect": {"error":{"code":"rego_type_error","message":"sprintf: arity mismatch"}}
  },
  {
    "id": "L061-sprintf.check-input", "leaf": "L061-sprintf",
    "query": "sprintf(input.format, input.args) = x",
    "input": "{\"format\":\"%T %v %s %q %b\",\"args\":[1e2,12345678901234567890,{\"x\":true},\"日\",3]}", "strict": false,
    "expect": {"result":[{"x":"float64 12345678901234567890 {\"x\": true} \"日\" 11"}]}
  },
  {
    "id": "L061-sprintf.check-type-boundary", "leaf": "L061-sprintf",
    "query": "sprintf(\"%T %T %T %T\", [-9223372036854775808, -9223372036854775809, 9223372036854775807, 9223372036854775808]) = x",
    "expect": {"result":[{"x":"int64 *big.Int int64 *big.Int"}]}
  },
  {
    "id": "L061-sprintf.check-ordering", "leaf": "L061-sprintf",
    "query": "sprintf(\"%s %v %q\", [{\"z\": 1.00, 2: {\"B\",\"A\"}}, {2,false,null,1}, set()]) = x",
    "expect": {"result":[{"x":"{2: {\"A\", \"B\"}, \"z\": 1.00} {null, false, 1, 2} \"set()\""}]}
  },
  {
    "id": "L061-sprintf.check-quotes", "leaf": "L061-sprintf",
    "query": "sprintf(\"%#q %#+q %+q %q %#v\", [\"日\", \"é\\n\", \"😀\", \"a\\t\\u0000\", \"abc\"]) = x",
    "expect": {"result":[{"x":"`日` \"\\u00e9\\n\" \"\\U0001f600\" \"a\\t\\x00\" \"abc\""}]}
  },
  {
    "id": "L061-sprintf.check-characters", "leaf": "L061-sprintf",
    "query": "sprintf(\"%q %c %+q %#U %U %c\", [39, 65, 128512, 233, -1, 55296]) = x",
    "expect": {"result":[{"x":"'\\'' A '\\U0001f600' U+00E9 'é' U+FFFFFFFFFFFFFFFF �"}]}
  },
  {
    "id": "L061-sprintf.check-float-general-sharp", "leaf": "L061-sprintf",
    "query": "sprintf(\"%#g %G %#.1g %.2g %.5g\", [0.0, 1e6, 0.1, 1234.0, 0.0123456]) = x",
    "expect": {"result":[{"x":"0.00000 1E+06 0.1 1.2e+03 0.012346"}]}
  },
  {
    "id": "L061-sprintf.check-wrong-verb", "leaf": "L061-sprintf",
    "query": "sprintf(\"%s %t %s %d %#08.2d %q\", [5, true, 1.0, null, 3.14, 9223372036854775808]) = x",
    "expect": {"result":[{"x":"%!s(int64=5) %!t(string=true) %!s(float64=1) %!d(string=null) %!d(float64=000003.1) %!q(big.Int=9223372036854775808)"}]}
  },
  {
    "id": "L061-sprintf.check-extra-arguments", "leaf": "L061-sprintf",
    "query": "sprintf(\"%%\", [null, 2.0, 9223372036854775808]) = x",
    "expect": {"result":[{"x":"%%!(EXTRA string=null, float64=2, *big.Int=9223372036854775808)"}]}
  },
  {
    "id": "L061-sprintf.check-missing-fields", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v %d %*.*f %🚀 %\", [false]) = x",
    "expect": {"result":[{"x":"false %!d(MISSING) %!(BADWIDTH)%!(BADPREC)%!f(MISSING) %!🚀(MISSING) %!(NOVERB)"}]}
  },
  {
    "id": "L061-sprintf.check-dot-invalid", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v\", [input.5]) = x",
    "expect": {"error":{"code":"rego_parse_error"}}
  },
  {
    "id": "L061-sprintf.check-dot-exponent", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v\", [.5e+]) = x",
    "expect": {"error":{"code":"rego_parse_error"}}
  },
  {
    "id": "L061-sprintf.check-dot-key", "leaf": "L061-sprintf",
    "query": "sprintf(\"%v %v\", [{.1, .10, -.1}, {.5:\"ok\"}[0.50]]) = x",
    "expect": {"result":[{"x":"{-.1, .1} ok"}]}
  },
  {
    "id": "L061-sprintf.check-large", "leaf": "L061-sprintf",
    "query": "sprintf(\"%[1]s %#[1]x %+[1]v\", [123456789012345678901234567890]) = x",
    "expect": {"result":[{"x":"123456789012345678901234567890 0x18ee90ff6c373e0ee4e3f0ad2 +123456789012345678901234567890"}]}
  },
  {
    "id": "L061-sprintf.check-float-digits", "leaf": "L061-sprintf",
    "query": "sprintf(\"%.55f %.16e\", [0.1, 1.2345678912345678]) = x",
    "expect": {"result":[{"x":"0.1000000000000000055511151231257827021181583404541015625 1.2345678912345679e+00"}]}
  }
];

function outcome({ query, input, strict }) {
  try {
    const rows = JSON.parse(rego({ query, input, strict }));
    return { result: rows.map((row) => row.bindings) };
  } catch (err) {
    if (!(err instanceof RegoError)) throw err;
    const { code, message } = err;
    return { error: code === 'rego_parse_error' ? { code } : { code, message } };
  }
}

for (const example of cases) {
  const got = JSON.stringify(outcome(example));
  const want = JSON.stringify(example.expect);
  if (got !== want) throw new Error(`${example.id} expected ${want}, got ${got}`);
}

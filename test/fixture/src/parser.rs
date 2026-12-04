use std::collections::HashMap;
use std::fmt;

/// A token produced by the tokenizer.
#[derive(Debug, Clone, PartialEq)]
pub enum Token<'a> {
    Ident(&'a str),
    Number(f64),
    Symbol(char),
}

#[derive(Debug)]
pub struct ParseError {
    pub offset: usize,
    pub message: String,
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "at {}: {}", self.offset, self.message)
    }
}

pub fn tokenize(input: &str) -> Result<Vec<Token<'_>>, ParseError> {
    let mut tokens = Vec::with_capacity(input.len() / 2);
    let mut counts: HashMap<char, usize> = HashMap::new();
    for (offset, ch) in input.char_indices() {
        match ch {
            ' ' | '\t' => continue,
            '0'..='9' => tokens.push(Token::Number(ch.to_digit(10).unwrap() as f64)),
            'a'..='z' | 'A'..='Z' => tokens.push(Token::Ident(&input[offset..offset + 1])),
            '+' | '-' | '*' | '/' => {
                *counts.entry(ch).or_insert(0) += 1;
                tokens.push(Token::Symbol(ch));
            }
            other => return Err(ParseError { offset, message: format!("unexpected {other:?}") }),
        }
    }
    Ok(tokens)
}
